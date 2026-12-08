// Rappels (notifications) : répétitions et sets, la veille à 19h et le jour même (2 h avant, ou 8h).
// Appelée toutes les 15 minutes par pg_cron (en-tête x-cron-key), ou par l'app pour un test
// (« Envoyer un test », avec la connexion de la personne). Clés rangées dans le Vault de la base.
import webpush from 'npm:web-push@3.6.7';
const URL_ = Deno.env.get('SUPABASE_URL') || '';
const KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
const H = { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' };
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, 'content-type': 'application/json' } });
const rest = (path: string, init: RequestInit = {}) => fetch(URL_ + '/rest/v1/' + path, { ...init, headers: { ...H, ...(init.headers || {}) } });
type Sub = { endpoint: string; user_id: string; p256dh: string; auth: string; tz: string; want_reh: boolean; want_set: boolean };
type Row = { user_id: string; doc_id: string; kind: 'reh' | 'set'; data: Record<string, unknown>; team_name: string | null; set_name: string | null; n_songs: number | null; my_ans: string | null };
const pad = (n: number) => String(n).padStart(2, '0');
// heure locale « AAAA-MM-JJTHH:MM » dans le fuseau de l'appareil
function localNow(tz: string) {
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value]));
    return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
  } catch { return localNow('Europe/Paris'); }
}
const shift = (stamp: string, min: number) => { const [d, t] = stamp.split('T'); const [y, m, dd] = d.split('-').map(Number), [h, mi] = t.split(':').map(Number); const x = new Date(Date.UTC(y, m - 1, dd, h, mi + min)); return `${x.getUTCFullYear()}-${pad(x.getUTCMonth() + 1)}-${pad(x.getUTCDate())}T${pad(x.getUTCHours())}:${pad(x.getUTCMinutes())}`; };
const hfr = (t: string) => t ? t.replace(':', 'h') : '';
function message(r: Row, slot: 'eve' | 'day') {
  const d = r.data || {}, time = /^\d\d:\d\d$/.test(String(d.time || '')) ? String(d.time) : '', place = String(d.place || '').trim();
  const when = slot === 'eve' ? 'demain' : 'aujourd\'hui';
  if (r.kind === 'reh') {
    const title = 'Répétition ' + when + (time ? ' à ' + hfr(time) : '') + (r.team_name ? ' · ' + r.team_name : '');
    const body = [place, r.set_name ? 'Set : ' + r.set_name : '', r.team_name && !r.my_ans ? 'Tu n\'as pas encore répondu' : r.my_ans === 'maybe' ? 'Ta réponse : peut-être' : ''].filter(Boolean).join(' · ') || 'Ouvre l\'app pour les détails';
    return { title, body, tag: 'reh-' + r.doc_id, open: 'reh:' + r.doc_id };
  }
  const name = String(d.name || r.set_name || '').trim() || 'Set';
  const title = (slot === 'eve' ? 'Demain : ' : 'Aujourd\'hui : ') + name;
  const body = [time ? hfr(time) : '', place, r.n_songs ? r.n_songs + ' chant' + (r.n_songs > 1 ? 's' : '') : '', r.team_name || ''].filter(Boolean).join(' · ') || 'Ouvre le set pour revoir les chants';
  return { title, body, tag: 'set-' + r.doc_id, open: 'set:' + r.doc_id };
}
async function send(sub: Sub, payload: unknown) {
  try { await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, JSON.stringify(payload), { TTL: 6 * 3600, urgency: 'high' }); return true; }
  catch (e) {
    const code = (e as { statusCode?: number }).statusCode;
    if (code === 404 || code === 410) await rest('push_subs?endpoint=eq.' + encodeURIComponent(sub.endpoint), { method: 'DELETE' }); // appareil désabonné
    return false;
  }
}
Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const keys = (await (await rest('rpc/push_keys', { method: 'POST', body: '{}' })).json())[0];
  if (!keys || !keys.vapid_private) return json({ error: 'cles_absentes' }, 500);
  webpush.setVapidDetails('https://billy-leusky.github.io/Notes/', keys.vapid_public, keys.vapid_private);
  // Test depuis l'app : notification immédiate sur les appareils de la personne connectée
  if (req.headers.get('x-cron-key') !== keys.cron_key) {
    const au = await fetch(URL_ + '/auth/v1/user', { headers: { apikey: KEY, Authorization: req.headers.get('Authorization') || '' } });
    if (!au.ok) return json({ error: 'non_connecte' }, 401);
    const me = await au.json();
    const subs: Sub[] = await (await rest('push_subs?user_id=eq.' + me.id)).json();
    let ok = 0; for (const s of subs) if (await send(s, { title: '🔔 Rappels activés', body: 'Tu recevras un rappel la veille et le jour des répétitions et des sets.', tag: 'test', open: '' })) ok++;
    return json({ sent: ok, devices: subs.length });
  }
  const [rows, subs]: [Row[], Sub[]] = await Promise.all([(await rest('rpc/push_due_rows', { method: 'POST', body: '{}' })).json(), (await rest('push_subs?select=*')).json()]);
  const byUser = new Map<string, Sub[]>(); for (const s of subs) { if (!byUser.has(s.user_id)) byUser.set(s.user_id, []); byUser.get(s.user_id)!.push(s); }
  let sent = 0;
  for (const r of rows) {
    const us = (byUser.get(r.user_id) || []).filter(s => r.kind === 'reh' ? s.want_reh : s.want_set); if (!us.length) continue;
    if (r.kind === 'reh' && r.my_ans === 'no') continue; // absent : pas de rappel
    const d = r.data || {}, date = String(d.date || ''); if (!/^\d{4}-\d\d-\d\d$/.test(date)) continue;
    const time = /^\d\d:\d\d$/.test(String(d.time || '')) ? String(d.time) : '';
    const start = time ? date + 'T' + time : date + 'T22:00', dayFrom = time ? shift(start, -120) : date + 'T08:00', eveFrom = shift(date + 'T19:00', -1440);
    const now = localNow(us[0].tz || 'Europe/Paris');
    const eveTo = dayFrom < date + 'T00:00' ? dayFrom : date + 'T00:00'; // la veille au soir seulement
    const slot = now >= dayFrom && now < start ? 'day' : now >= eveFrom && now < eveTo ? 'eve' : null;
    if (!slot) continue;
    const hm = now.slice(11); if (hm >= '22:00' || hm < '07:30') continue; // pas de notification la nuit
    // une seule fois par personne, rendez-vous et moment (le rappel « veille » est sauté s'il est trop tard)
    const ins = await rest('push_log', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=representation' }, body: JSON.stringify(slot === 'day' ? [{ user_id: r.user_id, doc_id: r.doc_id, slot: 'day' }, { user_id: r.user_id, doc_id: r.doc_id, slot: 'eve' }] : [{ user_id: r.user_id, doc_id: r.doc_id, slot }]) });
    const got = ins.ok ? await ins.json() : [];
    if (!got.some((x: { slot: string }) => x.slot === slot)) continue;
    const m = message(r, slot);
    for (const s of us) if (await send(s, m)) sent++;
  }
  return json({ rows: rows.length, sent });
});
