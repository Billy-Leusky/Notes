// Fonction « audio-url » : donne à l'app des liens temporaires (15 min) pour envoyer, écouter
// ou supprimer un enregistrement stocké chez Cloudflare R2. Les clés R2 restent ici, côté
// serveur (secrets de la fonction) : l'app ne les voit jamais.
// Règles : on n'envoie et ne supprime que SES fichiers ; on n'écoute que les enregistrements
// qu'on a le droit de voir (mêmes règles d'accès que la table « docs »).
// Un enregistrement supprimé reste 20 jours dans la corbeille avant que son fichier soit effacé.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { AwsClient } from "npm:aws4fetch@1.0.20";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });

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

  let body: { op?: string; id?: string; owner?: string; set?: string; size?: number; why?: string } = {};
  try { body = await req.json(); } catch { /* corps vide */ }
  const { op } = body;
  const aws = new AwsClient({ accessKeyId: KEY, secretAccessKey: SEC, service: "s3", region: "auto" });
  const base = `https://${ACC}.r2.cloudflarestorage.com/${BUCKET}`;

  // Limite par compte en mode mixte (Mo, secret AUDIO_QUOTA_MB) ; les comptes « tout dans le cloud » n'en ont pas
  const QUOTA = (+(Deno.env.get("AUDIO_QUOTA_MB") || "") || 200) * 1024 * 1024;
  const mineBytes = async () => {
    let n = 0, token = "";
    for (let i = 0; i < 20; i++) {
      const u = new URL(base); u.searchParams.set("list-type", "2"); u.searchParams.set("max-keys", "1000"); u.searchParams.set("prefix", user.id + "/");
      if (token) u.searchParams.set("continuation-token", token);
      const r = await aws.fetch(u.toString()); if (!r.ok) throw new Error("R2 " + r.status);
      const xml = await r.text();
      for (const m of xml.matchAll(/<Size>(\d+)<\/Size>/g)) n += +m[1];
      const next = xml.match(/<NextContinuationToken>([^<]*)<\/NextContinuationToken>/); if (!next) break; token = next[1];
    }
    return n;
  };
  const isFull = async () => { const { data, error } = await sb.rpc("my_cloud_full"); return error ? true : !!data; };
  // Mon espace : ce que j'occupe et ma limite (null : pas de limite)
  if (op === "mine") {
    try { const [used, full] = await Promise.all([mineBytes(), isFull()]); return json({ used, limit: full ? null : QUOTA }); }
    catch (e) { return json({ error: String((e as Error).message || e) }, 502); }
  }

  // « full » : tous les audios de ce compte restent dans le cloud ; false : mode mixte (les anciens restent sur l'appareil)
  if (op === "status") { const { data, error } = await sb.rpc("my_cloud_full"); return json({ enabled: true, ...(error ? {} : { full: !!data }) }); }

  // Corbeille : ce qui y est depuis plus de 20 jours est effacé pour de bon, fichiers audio compris.
  // (Déclenché de temps en temps par l'app ; ne touche qu'aux éléments expirés.)
  if (op === "purge") {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    // un échec passager (connexion à la base) est réessayé une fois ; le détail est gardé dans les journaux
    let { data, error } = await admin.rpc("purge_trash_service");
    if (error) { console.error("purge (1er essai)", error.code, error.message, error.details, error.hint); await new Promise((r) => setTimeout(r, 1500)); ({ data, error } = await admin.rpc("purge_trash_service")); }
    if (error) { console.error("purge", error.code, error.message, error.details, error.hint); return json({ error: error.message, code: error.code }, 500); }
    const files: string[] = [];
    type Att = { o?: string; f?: string };
    const att = (x: Att | null | undefined) => { if (x && /^[0-9a-f-]{36}$/.test(x.o || "") && /^[a-z0-9]{6,40}$/i.test(x.f || "")) files.push(x.o + "/" + x.f); };
    for (const d of (data || []) as { id: string; kind: string; owner: string; html?: string; prog?: Att; docs?: Att[] }[]) {
      // documents de l'évènement joints à un set (envoyés par un responsable, pas forcément l'auteur du set)
      if (d.kind === "set") { att(d.prog); if (Array.isArray(d.docs)) d.docs.forEach(att); }
      if (!/^[0-9a-f-]{36}$/.test(d.owner || "")) continue;
      if (d.kind === "rec") files.push(d.owner + "/" + d.id);
      if (d.kind === "note" && d.html) for (const m of d.html.matchAll(/class="rec"[^>]*data-id="([a-z0-9]{6,40})"|data-id="([a-z0-9]{6,40})"[^>]*class="rec"/gi)) files.push(d.owner + "/" + (m[1] || m[2]));
    }
    for (const f of files) { try { await aws.fetch(`${base}/${f}`, { method: "DELETE" }); } catch { /* déjà absent */ } }
    if (files.length) await admin.storage.from("audio").remove(files);
    return json({ ok: true, docs: (data || []).length, files: files.length });
  }

  // Espace utilisé dans le bucket (pour les réglages de l'app)
  if (op === "usage") {
    let bytes = 0, files = 0, mine = 0, token = "";
    for (let i = 0; i < 50; i++) {
      const u = new URL(base); u.searchParams.set("list-type", "2"); u.searchParams.set("max-keys", "1000");
      if (token) u.searchParams.set("continuation-token", token);
      const r = await aws.fetch(u.toString());
      if (!r.ok) return json({ error: "R2 " + r.status }, 502);
      const xml = await r.text();
      for (const m of xml.matchAll(/<Contents>[\s\S]*?<Key>([^<]*)<\/Key>[\s\S]*?<Size>(\d+)<\/Size>[\s\S]*?<\/Contents>/g)) {
        files++; bytes += +m[2]; if (m[1].startsWith(user.id + "/")) mine += +m[2];
      }
      const next = xml.match(/<NextContinuationToken>([^<]*)<\/NextContinuationToken>/);
      if (!next) break; token = next[1];
    }
    return json({ enabled: true, bytes, files, mine, limit: 10 * 1024 ** 3 });
  }

  const id = String(body.id || ""), owner = String(body.owner || user.id);
  if (!/^[a-z0-9]{6,40}$/i.test(id)) return json({ error: "Identifiant invalide" }, 400);
  if (!/^[0-9a-f-]{36}$/.test(owner)) return json({ error: "Auteur invalide" }, 400);
  const url = `${base}/${owner}/${id}`;

  // Taille du fichier dans le cloud (vérification avant de ne garder que la copie de l'appareil)
  if (op === "size") {
    if (owner !== user.id) return json({ error: "Seul l'auteur peut vérifier ce fichier" }, 403);
    const r = await aws.fetch(url, { method: "HEAD" });
    return json({ size: r.ok ? +(r.headers.get("content-length") || -1) : r.status === 404 ? 0 : -1 });
  }

  if (op === "put" || op === "delete") {
    if (owner !== user.id) return json({ error: "Seul l'auteur peut modifier ce fichier" }, 403);
    if (op === "delete") { const r = await aws.fetch(url, { method: "DELETE" }); return json({ ok: r.ok || r.status === 404 }); }
    // Limite atteinte : l'audio reste sur l'appareil. Exceptions : documents joints aux sets (« doc »)
    // et copies de passage pour « Faire venir » (« tmp », effacées après coup).
    if (body.why !== "doc" && body.why !== "tmp" && !(await isFull())) {
      try { const used = await mineBytes(); if (used + Math.max(0, +(body.size || 0) || 0) > QUOTA) return json({ error: "quota", used, limit: QUOTA }); }
      catch (e) { return json({ error: String((e as Error).message || e) }, 502); }
    }
  } else if (op === "get") {
    if (owner !== user.id) {
      // un enregistrement qu'on peut voir, ou un document joint à un set qu'on peut voir
      const { data } = await sb.from("docs").select("id").eq("id", id).maybeSingle();
      let ok = !!data;
      if (!ok && /^[a-z0-9]{6,40}$/i.test(String(body.set || ""))) {
        const { data: s } = await sb.from("docs").select("data").eq("id", String(body.set)).eq("kind", "set").maybeSingle();
        const sd = (s && s.data) || {};
        const list = [...(Array.isArray(sd.docs) ? sd.docs : []), ...(sd.prog ? [sd.prog] : [])] as { o?: string; f?: string }[];
        ok = list.some((x) => x && x.f === id && x.o === owner);
      }
      if (!ok) return json({ error: "Accès refusé" }, 403);
    }
  } else return json({ error: "Opération inconnue" }, 400);

  const u = new URL(url); u.searchParams.set("X-Amz-Expires", "900");
  const signed = await aws.sign(new Request(u.toString(), { method: op === "put" ? "PUT" : "GET" }), { aws: { signQuery: true } });
  return json({ url: signed.url });
});
