// Faux cloud pour les essais : le vrai code de la fonction « video-relay », avec une base et un stockage en mémoire.
// node --experimental-strip-types nuage.mjs [port]   /_fiche?id=… lit (GET) ou pose (POST) une fiche ; /_r2 liste le stockage ; /_coupe?on=1 coupe Internet ; /_lent?ms=…
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { stripTypeScriptTypes } from 'node:module';
const PORT = +(process.argv[2] || 8787), here = path.dirname(new URL(import.meta.url).pathname), U = '11111111-2222-3333-4444-555555555555';
const docs = new Map(), r2 = new Map(), stat = { put: 0, get: 0, debut: 0, appels: 0, octets: 0 }; let coupe = false, lent = 0, host = '127.0.0.1:' + PORT;
const at = (o, c) => { const m = c.match(/^data->>?(\w+)$/), v = m ? o.data[m[1]] : o[c]; return m && c.includes('->>') && v != null && typeof v === 'object' ? JSON.stringify(v) : v; };
globalThis.__client = (_u, _k, opt) => ({
  auth: { getUser: async () => ({ data: { user: /^Bearer /.test(opt?.global?.headers?.Authorization || '') ? { id: U } : null } }) },
  from: () => { const w = []; let up = null, one = false; const q = { select: () => q, limit: () => q, update: x => (up = x, q), eq: (c, v) => (w.push(o => at(o, c) === v), q), neq: (c, v) => (w.push(o => at(o, c) != null && at(o, c) !== v), q), not: (c, _o, v) => (w.push(o => at(o, c) != v), q), maybeSingle: () => (one = true, q),
    then: (a, b) => Promise.resolve().then(() => { const l = [...docs.values()].filter(o => w.every(f => f(o))); if (up) for (const o of l) Object.assign(o, structuredClone(up)); const r = structuredClone(l); return { data: one ? r[0] || null : r, error: null }; }).then(a, b) }; return q; } });
globalThis.__aws = class { async sign(q) { return { url: q.url + '&m=' + q.method }; } async fetch(u, o = {}) { const x = new URL(u), key = decodeURIComponent(x.pathname.split('/').slice(2).join('/')), m = o.method || 'GET';
  if (x.searchParams.get('list-type')) { const p = x.searchParams.get('prefix'); return new Response([...r2].filter(([k]) => k.startsWith(p)).map(([k, b]) => `<Contents><Key>${k}</Key><Size>${b.length}</Size><LastModified>${new Date().toISOString()}</LastModified></Contents>`).join('')); }
  if (m === 'PUT') { r2.set(key, Buffer.from(o.body)); return new Response(''); } if (m === 'DELETE') { r2.delete(key); return new Response(null, { status: 204 }); } return r2.has(key) ? new Response(r2.get(key)) : new Response('', { status: 404 }); } };
const env = { R2_ACCOUNT_ID: 'x', R2_ACCESS_KEY_ID: 'x', R2_SECRET_ACCESS_KEY: 'x', SUPABASE_URL: 'x', SUPABASE_ANON_KEY: 'x', SUPABASE_SERVICE_ROLE_KEY: 'secret-d-essai' }; let fn;
globalThis.Deno = { env: { get: k => env[k] }, serve: f => { fn = f; } };
const src = fs.readFileSync([here + '/../../supabase/functions/video-relay/index.ts', here + '/video-relay.ts'].find(f => fs.existsSync(f)), 'utf8').replace(/^import \{ createClient \}.*$/m, 'const createClient = globalThis.__client;').replace(/^import \{ AwsClient \}.*$/m, 'const AwsClient = globalThis.__aws;').replace(/https:\/\/\$\{ACC\}\.r2\.cloudflarestorage\.com/, 'http://r2');
const tmp = path.join(fs.mkdtempSync(os.tmpdir() + '/nuage-'), 'f.mjs'); fs.writeFileSync(tmp, stripTypeScriptTypes(src)); await import(tmp);
const read = q => new Promise((ok, no) => { const l = []; q.on('data', d => l.push(d)); q.on('end', () => ok(Buffer.concat(l))); q.on('error', no); q.on('aborted', no); });
http.createServer(async (q, r) => {
  try {
    const u = new URL(q.url, 'http://x'), cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }; if (q.method === 'OPTIONS') { r.writeHead(204, cors); return r.end(); }
    if (u.pathname === '/_fiche') { if (q.method === 'POST') { const o = JSON.parse(await read(q)); docs.set(o.id, { user_id: U, kind: 'rec', deleted: false, updated: Date.now(), ...o }); } const o = docs.get(u.searchParams.get('id')); return r.end(JSON.stringify(o || null)); }
    if (u.pathname === '/_r2') return r.end(JSON.stringify({ l: [...r2.keys()], stat })); if (u.pathname === '/_coupe') { coupe = u.searchParams.get('on') === '1'; return r.end('ok'); } if (u.pathname === '/_lent') { lent = +u.searchParams.get('ms'); return r.end('ok'); }
    if (coupe) { q.socket.destroy(); return; }
    if (u.pathname.startsWith('/r2/')) { const key = decodeURIComponent(u.pathname.split('/').slice(3).join('/')); if (q.method === 'GET') stat.debut++; if (lent) await new Promise(z => setTimeout(z, lent));
      if (u.searchParams.get('m') !== q.method) { r.writeHead(403, cors); return r.end(); }
      if (q.method === 'PUT') { const b = await read(q); stat.put++; stat.octets += b.length; r2.set(key, b); r.writeHead(200, cors); return r.end(); } const b = r2.get(key); if (!b) { r.writeHead(404, cors); return r.end(); } stat.get++; r.writeHead(200, { ...cors, 'content-length': b.length }); return r.end(b); }
    stat.appels++; const body = await read(q), h = new Headers(); for (const k of ['authorization', 'x-appareil', 'content-type']) if (q.headers[k]) h.set(k, q.headers[k]);
    const a = await fn(new Request('http://x/', { method: q.method, headers: h, body })); let t = await a.text(); t = t.replaceAll('http://r2/', 'http://' + (q.headers.host || host) + '/r2/'); r.writeHead(a.status, { ...Object.fromEntries(a.headers), 'content-length': Buffer.byteLength(t) }); r.end(t);
  } catch (e) { console.error('nuage', e); try { r.writeHead(500); r.end(); } catch (x) { /* parti */ } }
}).listen(PORT, '0.0.0.0', () => console.log('nuage pret'));
