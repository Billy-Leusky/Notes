// Fonction « turn-creds » : donne à l'app des accès temporaires (4 h) au relais vidéo Cloudflare
// (TURN), utilisé par la caméra télécommandée quand la liaison directe entre deux appareils ne
// passe pas (partage de connexion, 4G, Wi-Fi qui isole les appareils).
// La clé TURN reste ici, côté serveur (secrets TURN_KEY_ID et TURN_KEY_API_TOKEN) : l'app ne la voit jamais.
// Plafond de sécurité : au-delà de TURN_CAP_GB Go relayés ce mois-ci (100 par défaut, tous comptes
// additionnés, d'après les compteurs envoyés par l'app), plus aucun accès n'est donné jusqu'au mois suivant.
// La partie gratuite de Cloudflare est de 1 000 Go par mois : on reste très loin de toute facturation.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });
const GB = 1024 ** 3;
let turnCookie = ""; // gardé en mémoire tant que la fonction reste chaude (demandes plus rapides)

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const KID = Deno.env.get("TURN_KEY_ID"), TOK = Deno.env.get("TURN_KEY_API_TOKEN");
  const cap = Math.max(1, Number(Deno.env.get("TURN_CAP_GB") || 100)) * GB;
  if (!KID || !TOK) {
    // aide au réglage : uniquement les NOMS des secrets qui ressemblent à ceux attendus (jamais les valeurs)
    const vus = Object.keys(Deno.env.toObject()).filter((k) => /turn|cloud|cf_|key_id|api_token/i.test(k));
    return json({ ok: false, reason: "non_configure", manque: [!KID && "TURN_KEY_ID", !TOK && "TURN_KEY_API_TOKEN"].filter(Boolean), vus });
  }

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") || "" } },
  });
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return json({ ok: false, reason: "connexion" }, 401);

  // Données relayées ce mois-ci (compteurs « rb » des appareils, rangés dans les notes privées « cu-… »)
  const month = new Date().toISOString().slice(0, 7);
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  let used = 0;
  const { data: rows, error } = await admin.from("docs").select("data").eq("kind", "pnote").like("id", "cu-%").eq("deleted", false);
  if (error) console.error("compteurs", error.message);
  for (const r of (rows || []) as { data: Record<string, { m?: string; rb?: number }> }[]) {
    for (const [k, v] of Object.entries(r.data || {})) if (k.startsWith("d_") && v && v.m === month) used += Math.max(0, Number(v.rb) || 0);
  }
  if (used >= cap) return json({ ok: false, reason: "plafond", used, cap });

  const headers: Record<string, string> = { Authorization: `Bearer ${TOK}`, "Content-Type": "application/json" };
  if (turnCookie) headers.Cookie = turnCookie;
  const res = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${KID}/credentials/generate-ice-servers`, {
    method: "POST", headers,
    // identifiant interne (début de l'id du compte) pour les statistiques Cloudflare : pas d'e-mail ni de nom
    body: JSON.stringify({ ttl: 14400, customIdentifier: "u" + user.id.replace(/-/g, "").slice(0, 16) }),
  });
  const ck = res.headers.get("Set-Cookie"); if (ck) turnCookie = ck.split(";")[0];
  if (!res.ok) { console.error("cloudflare", res.status, (await res.text()).slice(0, 300)); return json({ ok: false, reason: "cloudflare", status: res.status }, 502); }
  const out = await res.json();
  return json({ ok: true, iceServers: out.iceServers, used, cap, ttl: 14400 });
});
