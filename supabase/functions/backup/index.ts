// Fonction « backup » : sauvegarde quotidienne de la base (chants, sets, notes, équipes, membres…)
// dans Cloudflare R2, chez un autre hébergeur que la base : backup/AAAA-MM-JJ.json.gz (compressé).
// Lancée chaque nuit par pg_cron (en-tête x-cron-key), ou par l'administrateur de l'app.
// Chaque sauvegarde est relue et comptée avant de retirer les anciennes : on garde les 14 dernières
// et la première de chaque mois pendant un an. Les mots de passe et les sons n'y sont pas.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { AwsClient } from "npm:aws4fetch@1.0.20";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });
const NAME = /^backup\/\d{4}-\d{2}-\d{2}\.json\.gz$/;
// Tables sauvegardées et leur clé de tri (lecture par pages)
const TABLES: [string, string[]][] = [["docs", ["id"]], ["teams", ["id"]], ["team_members", ["team_id", "user_id"]], ["feedback", ["id"]]];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const URL_ = Deno.env.get("SUPABASE_URL")!;
  const admin = createClient(URL_, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  // Qui appelle ? la tâche planifiée, ou l'administrateur connecté
  const given = req.headers.get("x-cron-key") || "";
  let ok = false;
  if (given) { const { data } = await admin.rpc("backup_key"); ok = !!data && given === data; }
  else {
    const sb = createClient(URL_, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization") || "" } } });
    const { data: { user } } = await sb.auth.getUser();
    if (user) { const { data } = await sb.rpc("am_i_admin"); ok = data === true; }
  }
  if (!ok) return json({ error: "Réservé à l'administrateur" }, 403);

  const ACC = Deno.env.get("R2_ACCOUNT_ID"), KEY = Deno.env.get("R2_ACCESS_KEY_ID"), SEC = Deno.env.get("R2_SECRET_ACCESS_KEY");
  const BUCKET = Deno.env.get("R2_BUCKET") || "sets-notes-audio";
  if (!ACC || !KEY || !SEC) return json({ error: "Stockage non configuré" }, 503);
  const aws = new AwsClient({ accessKeyId: KEY, secretAccessKey: SEC, service: "s3", region: "auto" });
  const base = `https://${ACC}.r2.cloudflarestorage.com/${BUCKET}`;
  let body: { op?: string; name?: string } = {};
  try { body = await req.json(); } catch { /* corps vide */ }

  const list = async () => {
    const u = new URL(base); u.searchParams.set("list-type", "2"); u.searchParams.set("prefix", "backup/"); u.searchParams.set("max-keys", "1000");
    const r = await aws.fetch(u.toString()); if (!r.ok) throw new Error("R2 " + r.status);
    const out: { name: string; size: number; at: string }[] = [];
    for (const m of (await r.text()).matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)) {
      const g = (t: string) => (m[1].match(new RegExp(`<${t}>([^<]*)</${t}>`)) || [])[1] || "";
      if (NAME.test(g("Key"))) out.push({ name: g("Key"), size: +g("Size"), at: g("LastModified") });
    }
    return out.sort((a, b) => b.name.localeCompare(a.name));
  };

  try {
    if (body.op === "list") return json({ list: await list() });
    if (body.op === "get") {
      const name = String(body.name || ""); if (!NAME.test(name)) return json({ error: "Nom invalide" }, 400);
      const u = new URL(`${base}/${name}`); u.searchParams.set("X-Amz-Expires", "300");
      return json({ url: (await aws.sign(new Request(u.toString()), { aws: { signQuery: true } })).url });
    }
    if (body.op !== "run") return json({ error: "Opération inconnue" }, 400);

    const dump: Record<string, unknown> = { app: "Sets & Notes", kind: "base", version: 1, at: new Date().toISOString() };
    const count: Record<string, number> = {};
    for (const [t, keys] of TABLES) {
      const rows: unknown[] = [];
      for (let from = 0; ; from += 500) {
        let q = admin.from(t).select("*"); for (const k of keys) q = q.order(k);
        const { data, error } = await q.range(from, from + 499);
        if (error) throw new Error(t + " : " + error.message);
        rows.push(...(data || [])); if (!data || data.length < 500) break;
      }
      dump[t] = rows; count[t] = rows.length;
    }
    // comptes : identifiant et adresse seulement, pour rattacher les données à leur auteur
    const users: { id: string; email?: string; created_at: string }[] = [];
    for (let page = 1; page < 100; page++) {
      const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
      if (error) throw new Error("comptes : " + error.message);
      users.push(...data.users.map((u) => ({ id: u.id, email: u.email, created_at: u.created_at }))); if (data.users.length < 200) break;
    }
    dump.users = users; count.users = users.length;
    // lecture par pages : on compare avec le total réel (petite marge si la base bouge entre-temps)
    const { count: total, error: ce } = await admin.from("docs").select("id", { count: "exact", head: true });
    if (ce) throw new Error("comptage : " + ce.message);
    if (count.docs < (total || 0) - 5) throw new Error(`Sauvegarde incomplète : ${count.docs} / ${total}`);

    const gz = new Uint8Array(await new Response(new Blob([JSON.stringify(dump)]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer());
    const name = `backup/${new Date().toISOString().slice(0, 10)}.json.gz`;
    const put = await aws.fetch(`${base}/${name}`, { method: "PUT", body: gz, headers: { "Content-Type": "application/gzip" } });
    if (!put.ok) throw new Error("R2 envoi " + put.status);
    // relecture complète : on décompresse et on recompte
    const back = await aws.fetch(`${base}/${name}`); if (!back.ok || !back.body) throw new Error("R2 relecture " + back.status);
    const chk = JSON.parse(await new Response(back.body.pipeThrough(new DecompressionStream("gzip"))).text());
    if ((chk.docs || []).length !== count.docs || (chk.users || []).length !== count.users) throw new Error("Relecture différente");

    // ménage, seulement après une sauvegarde vérifiée et sans chute anormale de taille
    const all = await list(), prev = all.find((x) => x.name !== name);
    const shrunk = !!prev && gz.length < prev.size * 0.5; let removed = 0;
    if (!shrunk) {
      const keep = new Set(all.slice(0, 14).map((x) => x.name)), months = new Map<string, string>();
      for (const x of all) months.set(x.name.slice(7, 14), x.name); // la plus ancienne de chaque mois
      for (const m of [...months.keys()].sort().reverse().slice(0, 12)) keep.add(months.get(m)!);
      for (const x of all) if (!keep.has(x.name)) { await aws.fetch(`${base}/${x.name}`, { method: "DELETE" }); removed++; }
    }
    console.log("sauvegarde", name, gz.length, JSON.stringify(count), shrunk ? "TAILLE EN FORTE BAISSE" : "");
    return json({ ok: true, name, size: gz.length, count, shrunk, removed });
  } catch (e) {
    console.error("sauvegarde", String((e as Error).message || e));
    return json({ error: String((e as Error).message || e) }, 500);
  }
});
