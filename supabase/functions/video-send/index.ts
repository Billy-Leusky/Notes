// Fonction « video-send » : envoi de vidéos à des membres de son équipe.
// Les vidéos restent sur les appareils ; pour un envoi, elles passent TEMPORAIREMENT par Cloudflare R2 :
//   vt/<expéditeur>/<envoi>/<n>-<morceau>   morceaux des vidéos (8 Mo)
//   vt/<expéditeur>/<envoi>/m.json          description de l'envoi (titres, durées, destinataires)
//   vi/<destinataire>/<expéditeur>.<envoi>  boîte de réception (une entrée par destinataire)
// Entre deux appareils du même compte : mêmes morceaux, relus avec « mine-get », effacés avec « cancel ».
// Quand tous les destinataires ont reçu, tout est effacé ; sinon, au plus tard après 7 jours (op « sweep »).
// Règles : on n'envoie qu'à des membres d'une équipe dont on fait partie ; on ne télécharge que ce qu'on a reçu.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { AwsClient } from "npm:aws4fetch@1.0.20";
import webpush from "npm:web-push@3.6.7";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });
const UUID = /^[0-9a-f-]{36}$/, TID = /^[a-z0-9]{6,40}$/, PART = /^\d{1,3}-\d{1,5}$/;
const DAYS = 7;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const ACC = Deno.env.get("R2_ACCOUNT_ID"), KEY = Deno.env.get("R2_ACCESS_KEY_ID"), SEC = Deno.env.get("R2_SECRET_ACCESS_KEY");
  const BUCKET = Deno.env.get("R2_BUCKET") || "sets-notes-audio";
  if (!ACC || !KEY || !SEC) return json({ enabled: false });

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") || "" } },
  });
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return json({ error: "Connexion requise" }, 401);
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  let body: Record<string, unknown> = {};
  try { body = await req.json(); } catch { /* corps vide */ }
  const op = String(body.op || "");
  const aws = new AwsClient({ accessKeyId: KEY, secretAccessKey: SEC, service: "s3", region: "auto" });
  const base = `https://${ACC}.r2.cloudflarestorage.com/${BUCKET}`;
  const sign = async (key: string, method: "GET" | "PUT") => {
    const u = new URL(`${base}/${key}`); u.searchParams.set("X-Amz-Expires", "3600");
    return (await aws.sign(new Request(u.toString(), { method }), { aws: { signQuery: true } })).url;
  };
  const list = async (prefix: string) => {
    const out: { key: string; size: number; at: number }[] = []; let token = "";
    for (let i = 0; i < 50; i++) {
      const u = new URL(base); u.searchParams.set("list-type", "2"); u.searchParams.set("prefix", prefix); u.searchParams.set("max-keys", "1000");
      if (token) u.searchParams.set("continuation-token", token);
      const r = await aws.fetch(u.toString()); if (!r.ok) throw new Error("R2 " + r.status);
      const xml = await r.text();
      for (const m of xml.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)) {
        const k = (m[1].match(/<Key>([^<]*)<\/Key>/) || [])[1], s = (m[1].match(/<Size>(\d+)<\/Size>/) || [])[1], t = (m[1].match(/<LastModified>([^<]*)<\/LastModified>/) || [])[1];
        if (k) out.push({ key: k, size: +(s || 0), at: Date.parse(t || "") || 0 });
      }
      const next = xml.match(/<NextContinuationToken>([^<]*)<\/NextContinuationToken>/);
      if (!next) break; token = next[1];
    }
    return out;
  };
  const del = (key: string) => aws.fetch(`${base}/${key}`, { method: "DELETE" }).catch(() => null);
  const exists = async (key: string) => (await aws.fetch(`${base}/${key}`, { method: "HEAD" })).ok;
  const manifest = async (from: string, tid: string) => {
    const r = await aws.fetch(`${base}/vt/${from}/${tid}/m.json`); if (!r.ok) return null;
    try { return await r.json(); } catch { return null; }
  };
  const wipe = async (from: string, tid: string, to: string[]) => {
    for (const o of await list(`vt/${from}/${tid}/`)) await del(o.key);
    for (const u of to) await del(`vi/${u}/${from}.${tid}`);
  };

  if (op === "status") return json({ enabled: true });

  // Liens d'envoi des morceaux (l'expéditeur n'écrit que dans son propre dossier)
  if (op === "put") {
    const tid = String(body.tid || ""), keys = Array.isArray(body.keys) ? body.keys.map(String) : [];
    if (!TID.test(tid) || !keys.length || keys.length > 100 || !keys.every(k => PART.test(k))) return json({ error: "Demande invalide" }, 400);
    const urls: Record<string, string> = {};
    for (const k of keys) urls[k] = await sign(`vt/${user.id}/${tid}/${k}`, "PUT");
    return json({ urls });
  }

  // Envoi terminé : description + boîtes de réception + notification
  if (op === "send") {
    const tid = String(body.tid || ""), team = String(body.team || "");
    const to = [...new Set((Array.isArray(body.to) ? body.to : []).map(String))].filter(u => u !== user.id);
    const items = Array.isArray(body.items) ? body.items : [];
    if (!TID.test(tid) || !UUID.test(team) || !to.length || to.length > 100 || !to.every(u => UUID.test(u)) || !items.length || items.length > 50) return json({ error: "Demande invalide" }, 400);
    const { data: ms, error } = await admin.from("team_members").select("user_id,name").eq("team_id", team);
    if (error) return json({ error: error.message }, 500);
    const ids = new Set((ms || []).map((m: { user_id: string }) => m.user_id));
    if (!ids.has(user.id)) return json({ error: "Tu ne fais pas partie de cette équipe" }, 403);
    if (!to.every(u => ids.has(u))) return json({ error: "Destinataire hors de l'équipe" }, 403);
    const clean = items.map((x: Record<string, unknown>, n: number) => ({
      n, parts: Math.max(1, Math.min(9999, +(x.parts as number) || 1)), size: +(x.size as number) || 0,
      type: String(x.type || "video/mp4").slice(0, 60), title: String(x.title || "Vidéo").slice(0, 200), d: +(x.d as number) || 0,
      parent: String(x.parent || "").slice(0, 60), src: String(x.src || "").slice(0, 60),
      thumb: typeof x.thumb === "string" && x.thumb.length < 40000 && x.thumb.startsWith("data:image/") ? x.thumb : "",
    }));
    for (const it of clean) if (!(await exists(`vt/${user.id}/${tid}/${it.n}-${it.parts - 1}`))) return json({ error: "Envoi incomplet" }, 409);
    const fromName = ((ms || []).find((m: { user_id: string }) => m.user_id === user.id) as { name?: string } | undefined)?.name || "";
    const m = { from: user.id, fromName, team, to, items: clean, at: Date.now() };
    await aws.fetch(`${base}/vt/${user.id}/${tid}/m.json`, { method: "PUT", body: JSON.stringify(m), headers: { "content-type": "application/json" } });
    for (const u of to) await aws.fetch(`${base}/vi/${u}/${user.id}.${tid}`, { method: "PUT", body: "{}", headers: { "content-type": "application/json" } });
    // Notification sur les appareils des destinataires (si les rappels sont activés chez eux)
    let notified = 0;
    try {
      const { data: keys } = await admin.rpc("push_keys");
      const k = Array.isArray(keys) ? keys[0] : keys;
      if (k && k.vapid_private) {
        webpush.setVapidDetails("https://billy-leusky.github.io/Notes/", k.vapid_public, k.vapid_private);
        const { data: subs } = await admin.from("push_subs").select("endpoint,p256dh,auth,user_id").in("user_id", to);
        const n = clean.length, title = "🎬 " + (n > 1 ? n + " vidéos reçues" : "Vidéo reçue");
        const msg = JSON.stringify({ title, body: (fromName || "Un membre de l'équipe") + " t'a envoyé " + (n > 1 ? n + " vidéos" : "« " + clean[0].title + " »") + ". Ouvre l'app pour les recevoir.", tag: "vt-" + tid, open: "vt" });
        for (const s of (subs || []) as { endpoint: string; p256dh: string; auth: string }[]) {
          try { await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, msg, { TTL: 24 * 3600, urgency: "normal" }); notified++; } catch { /* appareil indisponible */ }
        }
      }
    } catch { /* pas de notification : l'app vérifie la boîte de réception toute seule */ }
    return json({ ok: true, notified });
  }

  // Boîte de réception
  if (op === "inbox") {
    const out = [];
    for (const o of await list(`vi/${user.id}/`)) {
      const name = o.key.split("/").pop() || "", [from, tid] = name.split(".");
      if (!UUID.test(from || "") || !TID.test(tid || "")) { await del(o.key); continue; }
      const m = await manifest(from, tid);
      if (!m || Date.now() - (m.at || 0) > DAYS * 86400000) { await del(o.key); continue; }
      out.push({ tid, from, fromName: m.fromName, team: m.team, items: m.items, at: m.at });
    }
    return json({ list: out });
  }

  // Liens de téléchargement (seulement pour un envoi qu'on a reçu)
  if (op === "get") {
    const from = String(body.from || ""), tid = String(body.tid || ""), keys = Array.isArray(body.keys) ? body.keys.map(String) : [];
    if (!UUID.test(from) || !TID.test(tid) || !keys.length || keys.length > 100 || !keys.every(k => PART.test(k))) return json({ error: "Demande invalide" }, 400);
    if (!(await exists(`vi/${user.id}/${from}.${tid}`))) return json({ error: "Envoi introuvable ou expiré" }, 404);
    const urls: Record<string, string> = {};
    for (const k of keys) urls[k] = await sign(`vt/${from}/${tid}/${k}`, "GET");
    return json({ urls });
  }

  // Entre ses propres appareils : on relit ses propres morceaux (vt/<moi>/<envoi>/…)
  if (op === "mine-get") {
    const tid = String(body.tid || ""), keys = Array.isArray(body.keys) ? body.keys.map(String) : [];
    if (!TID.test(tid) || !keys.length || keys.length > 100 || !keys.every(k => PART.test(k))) return json({ error: "Demande invalide" }, 400);
    if (!(await exists(`vt/${user.id}/${tid}/${keys[0]}`))) return json({ error: "Envoi introuvable ou expiré", gone: true }); // 200 : l'app lit le message
    const urls: Record<string, string> = {};
    for (const k of keys) urls[k] = await sign(`vt/${user.id}/${tid}/${k}`, "GET");
    return json({ urls });
  }

  // Bien reçu : on retire l'entrée ; si plus personne n'attend, on efface tout l'envoi
  if (op === "ack" || op === "refuse") {
    const from = String(body.from || ""), tid = String(body.tid || "");
    if (!UUID.test(from) || !TID.test(tid)) return json({ error: "Demande invalide" }, 400);
    await del(`vi/${user.id}/${from}.${tid}`);
    const m = await manifest(from, tid);
    if (!m || !(m.to || []).includes(user.id)) return json({ ok: true, wiped: false });
    const left = (await Promise.all((m.to || []).map((u: string) => exists(`vi/${u}/${from}.${tid}`)))).some(Boolean);
    if (!left) await wipe(from, tid, m.to || []);
    return json({ ok: true, wiped: !left });
  }

  // Suivi par l'expéditeur : qui n'a pas encore reçu
  if (op === "track") {
    const tids = (Array.isArray(body.tids) ? body.tids.map(String) : []).filter(t => TID.test(t)).slice(0, 30);
    const out: Record<string, { pending: string[]; gone: boolean }> = {};
    for (const tid of tids) {
      const m = await manifest(user.id, tid);
      if (!m) { out[tid] = { pending: [], gone: true }; continue; }
      const pend: string[] = [];
      for (const u of m.to || []) if (await exists(`vi/${u}/${user.id}.${tid}`)) pend.push(u);
      out[tid] = { pending: pend, gone: false };
    }
    return json({ track: out });
  }

  // L'expéditeur annule (ou abandonne un envoi inachevé)
  if (op === "cancel") {
    const tid = String(body.tid || "");
    if (!TID.test(tid)) return json({ error: "Demande invalide" }, 400);
    const m = await manifest(user.id, tid);
    await wipe(user.id, tid, m ? m.to || [] : []);
    return json({ ok: true });
  }

  // Ménage : tout ce qui a plus de 7 jours est effacé (déclenché de temps en temps par l'app)
  if (op === "sweep") {
    const lim = Date.now() - DAYS * 86400000; let n = 0;
    for (const p of ["vt/", "vi/"]) for (const o of await list(p)) if (o.at && o.at < lim) { await del(o.key); n++; }
    return json({ ok: true, deleted: n });
  }

  return json({ error: "Opération inconnue" }, 400);
});
