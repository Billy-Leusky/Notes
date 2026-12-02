// Lien d'agenda universel (iPhone, Samsung, Proton…) : transforme les infos d'une ou plusieurs
// répétitions, passées dans le lien (?e=…), en fichier agenda .ics servi par une vraie adresse web.
// Aucune donnée n'est lue ni enregistrée : tout vient du lien lui-même.
// Déployée sans vérification de jeton (verify_jwt = false) : le lien est ouvert depuis un agenda ou
// un navigateur, sans compte.
const esc = (v: string) => String(v || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const pad = (n: number) => String(n).padStart(2, '0');
function stamp(date: string, time: string, add = 0) {
  const [y, m, d] = date.split('-').map(Number);
  const [h, mi] = (time || '00:00').split(':').map(Number);
  const x = new Date(Date.UTC(y, m - 1, d, h, mi + add));
  return x.getUTCFullYear() + pad(x.getUTCMonth() + 1) + pad(x.getUTCDate()) + (time ? 'T' + pad(x.getUTCHours()) + pad(x.getUTCMinutes()) + '00' : '');
}
function fold(line: string) {
  const out: string[] = []; let cur = '';
  for (const ch of line) { if (new TextEncoder().encode(cur + ch).length > 73) { out.push(cur); cur = ' ' + ch; } else cur += ch; }
  out.push(cur); return out.join('\r\n');
}
Deno.serve((req: Request) => {
  const u = new URL(req.url);
  let evs: unknown[] = [];
  try {
    const b = (u.searchParams.get('e') || '').replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(b + '==='.slice((b.length + 3) % 4));
    evs = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0))));
  } catch (_) { evs = []; }
  if (!Array.isArray(evs)) evs = [];
  const now = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Sets & Notes//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  let n = 0;
  for (const e of evs.slice(0, 20)) {
    if (!Array.isArray(e)) continue;
    const [title, date, time, dur, place, desc] = e as [string, string, string, number, string, string];
    if (!/^\d{4}-\d\d-\d\d$/.test(String(date))) continue;
    const t = /^\d\d:\d\d$/.test(String(time || '')) ? String(time) : '';
    const d = Math.min(1440, Math.max(15, Number(dur) || 120));
    const next = (() => { const [y, m, dd] = String(date).split('-').map(Number); const x = new Date(Date.UTC(y, m - 1, dd + 1)); return x.getUTCFullYear() + '-' + pad(x.getUTCMonth() + 1) + '-' + pad(x.getUTCDate()); })();
    lines.push('BEGIN:VEVENT', 'UID:' + stamp(String(date), t) + '-' + (n++) + '-' + String(title || '').length + '@sets-notes', 'DTSTAMP:' + now,
      t ? 'DTSTART:' + stamp(String(date), t) : 'DTSTART;VALUE=DATE:' + stamp(String(date), ''),
      t ? 'DTEND:' + stamp(String(date), t, d) : 'DTEND;VALUE=DATE:' + stamp(next, ''),
      fold('SUMMARY:' + esc(String(title || 'Répétition').slice(0, 200))));
    if (place) lines.push(fold('LOCATION:' + esc(String(place).slice(0, 300))));
    if (desc) lines.push(fold('DESCRIPTION:' + esc(String(desc).slice(0, 2000))));
    lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Rappel', 'TRIGGER:-PT2H', 'END:VALARM', 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  if (!n) return new Response('Lien d\'agenda invalide.', { status: 400, headers: { 'content-type': 'text/plain; charset=utf-8', 'access-control-allow-origin': '*' } });
  return new Response(lines.join('\r\n') + '\r\n', { headers: {
    'content-type': 'text/calendar; charset=utf-8',
    'content-disposition': 'inline; filename="repetition.ics"',
    'cache-control': 'public, max-age=86400',
    'access-control-allow-origin': '*'
  } });
});
