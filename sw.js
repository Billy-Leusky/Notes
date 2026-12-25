// Service worker : garde l'app sur l'appareil pour qu'elle s'ouvre aussitôt, même avec un réseau faible ou sans Internet.
// - L'app s'ouvre toujours depuis la copie gardée ici : jamais d'attente du réseau.
// - À chaque ouverture, le navigateur vérifie si ce fichier a changé. Une nouvelle version est alors
//   téléchargée en entier à côté (tout ou rien), prend la place de l'ancienne, et l'app est prévenue.
// - Données (Supabase) : jamais interceptées, l'app gère elle-même le hors-ligne.
const V = 204; // = numéro de version dans index.html, app.js et app.css
const CACHE = 'sets-v' + V, LIBS = 'sets-libs';
const MAIN = ['./index.html', './app.css?v=' + V, './app.js?v=' + V, './saisons.js?v=1'];
const VENDOR = ['./vendor/supabase.js?v=2.45.4', './vendor/diff_match_patch.js?v=1']; // versions figées : gardées d'une mise à jour à l'autre
const MORE = ['./nwc.js?v=1', './manifest.webmanifest', './manifest-blanc.webmanifest', './icon-noir-180.png', './icon-noir-192.png', './icon-blanc-180.png', './icon-blanc-192.png', './logo-mark.png'];
const MARK = { './index.html': 'app.js?v=' + V + '"', ['./app.js?v=' + V]: 'Sets & Notes v' + V, ['./app.css?v=' + V]: 'Sets & Notes v' + V };
const ROOT = new URL('./', self.location).pathname;

// Un fichier de l'app, à la bonne version : juste après une publication, le réseau peut encore donner l'ancien
async function good(u) {
  for (const x of [u, u + (u.includes('?') ? '&' : '?') + 'sw=' + V + '-' + Date.now()]) {
    const r = await fetch(x, x === u ? {} : { cache: 'no-store' });
    if (r.ok && (!MARK[u] || (await r.clone().text()).slice(0, u.endsWith('.html') ? undefined : 300).includes(MARK[u]))) return r;
  }
  throw new Error('pas encore en ligne : ' + u);
}
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE), l = await caches.open(LIBS);
    // L'essentiel : tout, à la bonne version. Sinon on garde l'app actuelle et on réessaiera à la prochaine ouverture.
    await Promise.all([...MAIN.map(async u => c.put(u, await good(u))), ...VENDOR.map(async u => { if (!(await l.match(u))) await l.put(u, await good(u)); })]);
    await Promise.all([...MORE.map(u => c.add(u).catch(() => {})), l.match('./vendor/qrcode.js?v=1').then(h => h || l.add('./vendor/qrcode.js?v=1')).catch(() => {})]);
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('sets-') && k !== CACHE && k !== LIBS) await caches.delete(k);
    await self.clients.claim();
    for (const w of await self.clients.matchAll({ type: 'window' })) w.postMessage({ type: 'version', v: V });
  })());
});
self.addEventListener('message', e => { if (e.data && e.data.type === 'version?' && e.source) e.source.postMessage({ type: 'version', v: V }); });
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  // Seulement les fichiers de l'app (jamais les données, les audios ni les vidéos)
  if (req.method !== 'GET' || url.origin !== self.location.origin || !url.pathname.startsWith(ROOT) || url.searchParams.has('check') || req.headers.has('range')) return;
  if (req.mode !== 'navigate' && !/\.(js|css|png|webmanifest)$/.test(url.pathname)) return;
  e.respondWith(answer(e, req, url));
});
async function answer(e, req, url) {
  const page = req.mode === 'navigate', home = page && (url.pathname === ROOT || url.pathname === ROOT + 'index.html');
  const lib = url.pathname.startsWith(ROOT + 'vendor/') && url.searchParams.has('v'), c = await caches.open(lib ? LIBS : CACHE);
  const key = home ? './index.html' : page ? url.pathname : req;
  const net = async () => {
    const r = await fetch(page ? new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' }) : url.searchParams.has('v') ? req : new Request(req, { cache: 'no-cache' }));
    if (r && r.ok && r.type === 'basic') {
      const copy = r.clone();
      e.waitUntil((async () => {
        if (lib) for (const k of await c.keys()) if (new URL(k.url).pathname === url.pathname && k.url !== req.url) await c.delete(k); // ancienne version de la même bibliothèque
        await c.put(key, copy);
      })().catch(() => {}));
    }
    return r;
  };
  const hit = page && !home ? null : await c.match(key);
  if (hit) {
    if (!home && !url.searchParams.has('v')) e.waitUntil(net().catch(() => {})); // icônes, etc. : mises à jour en arrière-plan
    return hit;
  }
  try { return await net(); }
  catch (err) { return (await c.match(key)) || (await c.match(key, { ignoreSearch: true })) || (page ? await c.match('./index.html') : null) || Response.error(); }
}

// Rappels (notifications envoyées par le serveur la veille et le jour des répétitions et des sets)
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (er) { d = { title: 'Sets & Notes', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Sets & Notes', {
    body: d.body || '', tag: d.tag || undefined, renotify: !!d.tag, icon: 'icon-noir-192.png', badge: 'icon-noir-192.png', data: { open: d.open || '' }, lang: 'fr'
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const open = (e.notification.data && e.notification.data.open) || '';
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const c = all.find(x => x.url.startsWith(self.registration.scope));
    if (c) { try { await c.focus(); } catch (er) {} c.postMessage({ type: 'open', open }); return; }
    await self.clients.openWindow('./' + (open ? '#ouvrir=' + encodeURIComponent(open) : ''));
  })());
});
