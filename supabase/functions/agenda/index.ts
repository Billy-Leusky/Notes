// Abonnement d'agenda : https://…/functions/v1/agenda?t=<lien secret du compte>&tz=<fuseau>
// L'agenda (Apple, Google, Outlook…) lit cette adresse régulièrement et affiche les répétitions du
// compte (personnelles et partagées par ses équipes), avec les réponses « je viens / absent »,
// et ses sets (cultes, mariages…) avec la liste des chants, partie par partie.
// Paramètre w : « r » répétitions seules, « s » sets seuls, sinon les deux.
// Déployée sans vérification de jeton (verify_jwt = false) : l'agenda ne peut pas se connecter ;
// c'est le lien secret (64 caractères) qui identifie le compte. Rien n'est enregistré ici.
const URL_ = Deno.env.get('SUPABASE_URL') || '';
const KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
const esc = (v: unknown) => String(v ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const pad = (n: number) => String(n).padStart(2, '0');
function stamp(date: string, time: string, add = 0) {
  const [y, m, d] = date.split('-').map(Number), [h, mi] = (time || '00:00').split(':').map(Number);
  const x = new Date(Date.UTC(y, m - 1, d, h, mi + add));
  return x.getUTCFullYear() + pad(x.getUTCMonth() + 1) + pad(x.getUTCDate()) + (time ? 'T' + pad(x.getUTCHours()) + pad(x.getUTCMinutes()) + '00' : '');
}
function fold(line: string) {
  const out: string[] = []; let cur = '';
  for (const ch of line) { if (new TextEncoder().encode(cur + ch).length > 73) { out.push(cur); cur = ' ' + ch; } else cur += ch; }
  out.push(cur); return out.join('\r\n');
}
const ANS: Record<string, string> = { yes: 'je viens', maybe: 'peut-être', no: 'absent' };
Deno.serve(async (req: Request) => {
  const u = new URL(req.url), t = u.searchParams.get('t') || '';
  const tz = (u.searchParams.get('tz') || '').replace(/[^A-Za-z0-9_+\-/]/g, '').slice(0, 60);
  const txt = (s: string, status = 200) => new Response(s, { status, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  if (!/^[a-f0-9]{64}$/.test(t)) return txt('Lien d\'agenda invalide.', 404);
  const w = u.searchParams.get('w') || 'rs', wantR = w.includes('r'), wantS = w.includes('s');
  const rpc = (fn: string) => fetch(URL_ + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_token: t }) });
  const [r, rs] = await Promise.all([wantR ? rpc('cal_feed_rows') : null, wantS ? rpc('cal_feed_sets') : null]);
  if ((r && !r.ok) || (rs && !rs.ok)) return txt('Agenda momentanément indisponible.', 503);
  const sets = (rs ? await rs.json() : []) as { id: string; team_name: string | null; data: Record<string, unknown>; songs: { t: string; k: string; s: string }[] }[];
  const rows = (r ? await r.json() : []) as { id: string; team_name: string | null; set_name: string | null; data: Record<string, unknown>; my_ans: string | null; n_yes: number; n_maybe: number; n_no: number }[];
  const now = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Sets & Notes//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'X-WR-CALNAME:' + (wantS && !wantR ? 'Sets (Sets & Notes)' : !wantS ? 'Répétitions (Sets & Notes)' : 'Sets & Notes'), 'X-WR-CALDESC:' + esc('Mes répétitions et mes sets (et ceux de mes équipes)'), 'REFRESH-INTERVAL;VALUE=DURATION:PT1H', 'X-PUBLISHED-TTL:PT1H'];
  if (tz) L.push('X-WR-TIMEZONE:' + tz);
  for (const x of rows) {
    const d = x.data || {}, date = String(d.date || ''); if (!/^\d{4}-\d\d-\d\d$/.test(date)) continue;
    const time = /^\d\d:\d\d$/.test(String(d.time || '')) ? String(d.time) : '';
    const next = (() => { const [y, m, dd] = date.split('-').map(Number); const z = new Date(Date.UTC(y, m - 1, dd + 1)); return z.getUTCFullYear() + '-' + pad(z.getUTCMonth() + 1) + '-' + pad(z.getUTCDate()); })();
    const title = 'Répétition' + (x.set_name ? ' – ' + x.set_name : '') + (x.my_ans === 'no' ? ' (absent)' : x.my_ans === 'maybe' ? ' (peut-être)' : '');
    const desc = [
      x.team_name ? 'Équipe : ' + x.team_name + ' · ✓ ' + x.n_yes + (x.n_maybe ? ' · ? ' + x.n_maybe : '') + (x.n_no ? ' · ✗ ' + x.n_no : '') : '',
      x.team_name ? 'Ta réponse : ' + (x.my_ans ? ANS[x.my_ans] || x.my_ans : 'pas encore répondu (dans l\'app : Mes répétitions)') : '',
      Array.isArray(d.with) && d.with.length ? 'Avec : ' + (d.with as string[]).join(', ') : '',
      d.text ? String(d.text) : ''
    ].filter(Boolean).join('\n');
    L.push('BEGIN:VEVENT', 'UID:' + x.id + '@sets-notes', 'DTSTAMP:' + now,
      time ? 'DTSTART:' + stamp(date, time) : 'DTSTART;VALUE=DATE:' + stamp(date, ''),
      time ? 'DTEND:' + stamp(date, time, 120) : 'DTEND;VALUE=DATE:' + stamp(next, ''),
      fold('SUMMARY:' + esc(title)));
    if (d.place) L.push(fold('LOCATION:' + esc(d.place)));
    if (desc) L.push(fold('DESCRIPTION:' + esc(desc)));
    if (x.my_ans === 'maybe') L.push('STATUS:TENTATIVE');
    L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(title), 'TRIGGER:-PT2H', 'END:VALARM', 'END:VEVENT');
  }
  for (const x of sets) {
    const d = x.data || {}, date = String(d.date || ''); if (!/^\d{4}-\d\d-\d\d$/.test(date)) continue;
    const time = /^\d\d:\d\d$/.test(String(d.time || '')) ? String(d.time) : '';
    const next = (() => { const [y, m, dd] = date.split('-').map(Number); const z = new Date(Date.UTC(y, m - 1, dd + 1)); return z.getUTCFullYear() + '-' + pad(z.getUTCMonth() + 1) + '-' + pad(z.getUTCDate()); })();
    const title = '🎵 ' + (String(d.name || '').trim() || 'Set') + (x.team_name ? ' · ' + x.team_name : '');
    const list: string[] = []; let n = 0;
    for (const so of x.songs || []) { if (so.s) list.push((list.length ? '\n' : '') + '— ' + so.s + ' —'); list.push(++n + '. ' + so.t + (so.k ? ' (' + so.k + ')' : '')); }
    const desc = [x.team_name ? 'Équipe : ' + x.team_name : '', String(d.notes || '').trim(), list.length ? 'Chants :\n' + list.join('\n') : 'Pas encore de chants.', 'Ouvrir le set : https://billy-leusky.github.io/Notes/#ouvrir=set:' + x.id].filter(Boolean).join('\n\n');
    L.push('BEGIN:VEVENT', 'UID:' + x.id + '@sets-notes', 'DTSTAMP:' + now,
      time ? 'DTSTART:' + stamp(date, time) : 'DTSTART;VALUE=DATE:' + stamp(date, ''),
      time ? 'DTEND:' + stamp(date, time, 120) : 'DTEND;VALUE=DATE:' + stamp(next, ''),
      fold('SUMMARY:' + esc(title)));
    if (d.place) L.push(fold('LOCATION:' + esc(d.place)));
    L.push(fold('DESCRIPTION:' + esc(desc)));
    if (time) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(title), 'TRIGGER:-PT2H', 'END:VALARM');
    L.push('END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return new Response(L.join('\r\n') + '\r\n', { headers: {
    'content-type': 'text/calendar; charset=utf-8',
    'content-disposition': 'inline; filename="sets-notes.ics"',
    'cache-control': 'no-cache'
  } });
});
