// Fonction « video-relay » : faire venir une vidéo d'un appareil à l'autre, même app fermée (même compte).
// La demande et l'avancement sont dans la fiche de la vidéo (table docs, champs want / xfer / wnet / wc), comme dans la page.
//   vt/<compte>/<envoi>/0-<morceau>   morceaux (8 Mo), le temps du passage ; effacés à l'arrivée (ménage : video-send « sweep »)
//   vt/<compte>/appareils/<appareil>  adresse de l'app Android sur le Wi-Fi, pour le lien direct (valable 3 minutes)
// Qui appelle : la page (compte connecté) ou l'app Android, avec un jeton d'appareil qui ne sert qu'ici. Le jeton dure 60 jours,
// il est redonné à chaque ouverture de la page et ne permet que de voir, envoyer et recevoir ses propres vidéos demandées.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { AwsClient } from "npm:aws4fetch@1.0.20";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-appareil",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });
const UUID = /^[0-9a-f-]{36}$/, TID = /^[a-z0-9]{6,40}$/, DEV = /^[A-Za-z0-9]{4,40}$/, ID = /^[A-Za-z0-9-]{6,48}$/, DAY = 86400000;
const PART = 8 * 1024 * 1024, FRESH = 3 * 60000;
type Any = Record<string, any>; // deno-lint-ignore-line no-explicit-any

const enc = new TextEncoder(), hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
async function mac(txt: string) {
  const k = await crypto.subtle.importKey("raw", enc.encode("video-relay:" + Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", k, enc.encode(txt)));
}
const same = (a: string, b: string) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Demande invalide" }, 405);
  const ACC = Deno.env.get("R2_ACCOUNT_ID"), KEY = Deno.env.get("R2_ACCESS_KEY_ID"), SEC = Deno.env.get("R2_SECRET_ACCESS_KEY");
  const BUCKET = Deno.env.get("R2_BUCKET") || "sets-notes-audio", URL_ = Deno.env.get("SUPABASE_URL")!;
  if (!ACC || !KEY || !SEC) return json({ enabled: false });
  let body: Any = {}; try { body = await req.json(); } catch { /* vide */ }
  const op = String(body.op || ""), admin = createClient(URL_, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

  // Qui parle ?
  let uid = "", dev = ""; const tok = req.headers.get("x-appareil") || "";
  if (tok) {
    const [u, d, exp, sig] = tok.split(".");
    if (!UUID.test(u || "") || !DEV.test(d || "") || !/^\d{13}$/.test(exp || "") || +exp < Date.now() || !same(sig || "", await mac(`jeton|${u}|${d}|${exp}`))) return json({ error: "Jeton refusé", jeton: true }, 401);
    uid = u; dev = d;
  } else {
    const sb = createClient(URL_, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization") || "" } }, auth: { persistSession: false } });
    const { data: { user } } = await sb.auth.getUser(); if (!user) return json({ error: "Connexion requise" }, 401);
    uid = user.id; dev = String(body.dev || ""); if (!DEV.test(dev)) return json({ error: "Demande invalide" }, 400);
    if (op === "jeton") { const exp = Date.now() + 60 * DAY; return json({ jeton: `${uid}.${dev}.${exp}.${await mac(`jeton|${uid}|${dev}|${exp}`)}`, exp }); }
  }

  const aws = new AwsClient({ accessKeyId: KEY, secretAccessKey: SEC, service: "s3", region: "auto" }), base = `https://${ACC}.r2.cloudflarestorage.com/${BUCKET}`;
  const sign = async (key: string, method: "GET" | "PUT") => { const u = new URL(`${base}/${key}`); u.searchParams.set("X-Amz-Expires", "3600"); return (await aws.sign(new Request(u.toString(), { method }), { aws: { signQuery: true } })).url; };
  const parts = async (tid: string) => {
    const out = new Map<number, number>(); let token = "";
    for (let i = 0; i < 20; i++) {
      const u = new URL(base); u.searchParams.set("list-type", "2"); u.searchParams.set("prefix", `vt/${uid}/${tid}/0-`); if (token) u.searchParams.set("continuation-token", token);
      const r = await aws.fetch(u.toString()); if (!r.ok) throw new Error("R2 " + r.status); const xml = await r.text();
      for (const m of xml.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)) { const k = (m[1].match(/<Key>[^<]*\/0-(\d+)<\/Key>/) || [])[1], s = (m[1].match(/<Size>(\d+)<\/Size>/) || [])[1]; if (k) out.set(+k, +(s || 0)); }
      const next = xml.match(/<NextContinuationToken>([^<]*)<\/NextContinuationToken>/); if (!next) break; token = next[1];
    }
    return out;
  };
  const wipe = async (tid: string, n: number) => { if (TID.test(tid)) await Promise.all([...Array(Math.min(n || 0, 2000)).keys()].map(p => aws.fetch(`${base}/vt/${uid}/${tid}/0-${p}`, { method: "DELETE" }).catch(() => null))); };

  // Fiches : lecture, puis écriture seulement si personne n'y a touché entre-temps (sinon on relit)
  const row = async (id: string) => (await admin.from("docs").select("id,data,updated").eq("id", id).eq("user_id", uid).eq("kind", "rec").eq("deleted", false).maybeSingle()).data as { id: string; data: Any; updated: number } | null;
  const change = async (id: string, f: (d: Any) => Any | null) => {
    for (let i = 0; i < 6; i++) {
      const r = await row(id); if (!r || !r.data.video) return null; const x = f(r.data); if (!x) return r.data;
      const t = Date.now(), ts = { ...(r.data._ts || {}) }; for (const k in x) ts[k] = t; const data = { ...r.data, ...x, _ts: ts };
      const { data: ok, error } = await admin.from("docs").update({ data, updated: Math.max(t, r.updated + 1) }).eq("id", id).eq("user_id", uid).eq("updated", r.updated).select("id");
      if (error) throw new Error(error.message); if (ok && ok.length) return data;
    }
    throw new Error("Fiche occupée");
  };
  const cut = (o: Any, k: string) => { const x = { ...(o || {}) }; delete x[k]; return x; };
  const id = String(body.id || ""), bad = () => json({ error: "Demande invalide" }, 400);
  if (op !== "voir" && !ID.test(id)) return bad();

  try {
    // Ce qui attend cet appareil : vidéos à envoyer, vidéos à recevoir
    if (op === "voir") {
      const { data: rows, error } = await admin.from("docs").select("id,data").eq("user_id", uid).eq("kind", "rec").eq("deleted", false).not("data->video", "is", null).not("data->want", "is", null).neq("data->>want", "{}").limit(200);
      if (error) throw new Error(error.message); const recoit: Any[] = [], envoie: Any[] = [], seen = new Map<string, Any | null>();
      const near = async (d: string) => {
        if (!seen.has(d)) { let p: Any | null = null; if (DEV.test(d)) { const r = await aws.fetch(`${base}/vt/${uid}/appareils/${d}`); if (r.ok) { try { p = await r.json(); } catch { /* abîmé */ } } else await r.body?.cancel(); } seen.set(d, p && Date.now() - p.at < FRESH ? p : null); }
        return seen.get(d) || null;
      };
      const all = (rows || []).filter((r: Any) => r.data.want && typeof r.data.want === "object" && Object.keys(r.data.want).length);
      if (all.length && (tok || body.ici)) // « je suis réveillé »
         await aws.fetch(`${base}/vt/${uid}/appareils/${dev}`, { method: "PUT", body: JSON.stringify({ ips: (Array.isArray(body.ips) ? body.ips : []).map(String).filter((x: string) => /^[0-9.]{7,15}$/.test(x)).slice(0, 8), port: +body.port || 0, at: Date.now() }) });
      for (const r of all as { id: string; data: Any }[]) {
        const d = r.data, x = d.xfer || null, me = { id: r.id, t: String(d.title || "Vidéo"), prise: d.prise || 0, cam: d.cam || "", t0: d.t0 || d.at || 0, d: d.d || 0 };
        const xf = x && TID.test(x.tid || "") ? { tid: x.tid, parts: x.parts, size: x.size, type: x.type, ok: x.ok ? 1 : 0, att: x.att ? 1 : 0, by: x.by, from: x.from || "", at: x.at || 0, k: await mac(`lien|${uid}|${x.tid}`) } : {};
        if (d.want[dev]) { const p = x && x.by !== dev ? await near(x.by) : null; recoit.push({ ...me, ...xf, net: d.wnet && d.wnet[dev] ? 1 : 0, cher: d.wc ? d.wc[dev] ?? -1 : -1, lan: p && p.port > 0 ? { ips: p.ips, port: p.port } : null }); }
        const pour = []; for (const w of Object.keys(d.want)) if (w !== dev) pour.push({ dev: w, net: d.wnet && d.wnet[w] ? 1 : 0, cher: d.wc ? d.wc[w] ?? -1 : -1, la: !!(await near(w)) });
        if (pour.length && !d.want[dev]) envoie.push({ ...me, ...xf, pour });
      }
      return json({ recoit, envoie });
    }

    // « Je m'en occupe » : l'appareil qui a la vidéo commence un envoi
    if (op === "prend") {
      const size = Math.round(+body.size || 0); if (!(size > 0) || size > 60 * 1024 ** 3) return bad(); const n = Math.max(1, Math.ceil(size / PART)); let old = null as Any | null, tid = "";
      const d = await change(id, d => {
        const x = d.xfer; old = null; tid = ""; if (!d.want || !Object.keys(d.want).some(w => w !== dev)) return null;
        if (x && x.tid && x.by !== dev && Date.now() - (x.at || 0) < (x.ok ? 6 * DAY : 3 * 3600000)) return null; // un autre appareil s'en occupe
        if (x && x.by === dev && x.size === size && TID.test(x.tid || "") && Date.now() - (x.at || 0) < 6 * DAY) { tid = x.tid; return null; } // on reprend
        old = x || null; tid = crypto.randomUUID().replaceAll("-", "").slice(0, 24);
        return { xfer: { tid, by: dev, from: String(body.nom || "").slice(0, 60), at: Date.now(), parts: n, size, type: /^video\/[\w.+-]+$/.test(body.type || "") ? body.type : "video/mp4", ok: 0 } };
      });
      if (old && old.tid) await wipe(old.tid, old.parts); if (!d || !tid) return json({ ok: false });
      return json({ ok: true, tid, parts: n, fini: !!d.xfer.ok, k: await mac(`lien|${uid}|${tid}`) });
    }
    const r = await row(id); if (!r || !r.data.video) return json({ error: "Vidéo introuvable", parti: true });
    const x = r.data.xfer, good = x && TID.test(x.tid || "");

    // Liens pour envoyer les morceaux qui manquent
    if (op === "liens") {
      if (!good || x.by !== dev) return json({ error: "Envoi introuvable", parti: true }); const have = await parts(x.tid), urls: Record<string, string> = {}; let left = 0;
      for (let p = 0; p < x.parts; p++) { if (have.get(p) === Math.min(PART, x.size - p * PART)) continue; left++; if (left <= Math.min(30, +body.n || 9)) urls[p] = await sign(`vt/${uid}/${x.tid}/0-${p}`, "PUT"); }
      if (!left && !x.ok) await change(id, d => d.xfer && d.xfer.tid === x.tid && !d.xfer.ok ? { xfer: { ...d.xfer, ok: 1, att: 0, at: Date.now() } } : null);
      else if (left && x.att) await change(id, d => d.xfer && d.xfer.att ? { xfer: { ...d.xfer, att: 0 } } : null);
      return json({ urls, reste: left, parts: x.parts });
    }
    // Liens pour recevoir les morceaux déjà arrivés (l'autre appareil peut être encore en train d'envoyer)
    if (op === "morceaux") {
      if (!good || !(r.data.want || {})[dev]) return json({ error: "Envoi introuvable", parti: true });
      const have = new Set((Array.isArray(body.have) ? body.have : []).map(Number)), here = await parts(x.tid), urls: Record<string, string> = {}; let n = 0;
      if (x.ok && here.size < x.parts) { await change(id, d => d.xfer && d.xfer.tid === x.tid ? { xfer: null } : null); return json({ error: "Envoi expiré", parti: true }); } // l'autre appareil le renverra
      for (const [p, s] of [...here].sort((a, b) => a[0] - b[0])) if (!have.has(p) && p < x.parts && s === Math.min(PART, x.size - p * PART) && n++ < Math.min(30, +body.n || 9)) urls[p] = await sign(`vt/${uid}/${x.tid}/0-${p}`, "GET");
      return json({ tid: x.tid, parts: x.parts, size: x.size, type: x.type, ok: x.ok ? 1 : 0, la: here.size, urls });
    }
    // Lien direct impossible : faut-il passer par Internet ? (réponse donnée par l'appareil qui a demandé)
    if (op === "attend") { await change(id, d => d.xfer && d.xfer.by === dev && !d.xfer.ok && !d.xfer.att ? { xfer: { ...d.xfer, att: 1 } } : null); return json({ ok: true }); }
    if (op === "net") { await change(id, d => d.want && d.want[dev] && !(d.wnet && d.wnet[dev]) ? { wnet: { ...(d.wnet || {}), [dev]: Date.now() } } : null); return json({ ok: true }); }
    // Bien arrivée (ou demande annulée)
    if (op === "recu") {
      let tid = "", n = 0;
      await change(id, d => { tid = ""; if (!d.want || !d.want[dev]) return null; const want = cut(d.want, dev), o: Any = { want, wnet: cut(d.wnet, dev), wc: cut(d.wc, dev) }; if (!Object.keys(want).length) { if (d.xfer) { tid = d.xfer.tid || ""; n = d.xfer.parts || 0; } o.xfer = null; } return o; });
      if (tid) await wipe(tid, n); return json({ ok: true });
    }
    return json({ error: "Opération inconnue" }, 400);
  } catch (e) { return json({ error: String((e as Error).message || e) }, 500); }
});
