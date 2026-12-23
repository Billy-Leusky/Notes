// Service worker : garde l'app sur l'appareil pour qu'elle s'ouvre même sans Internet.
// - Fichiers de l'app : réseau d'abord (pour avoir la dernière version), sinon la copie gardée.
// - Bibliothèque Supabase (version figée) : copie gardée d'abord.
// - Données (Supabase) : jamais interceptées, l'app gère elle-même le hors-ligne.
const CACHE = 'sets-v202';
const CORE = ['./', './index.html', './app.css?v=202', './app.js?v=202', './nwc.js?v=1', './saisons.js?v=1', './vendor/diff_match_patch.js?v=1', './vendor/qrcode.js?v=1',
  './manifest.webmanifest', './icon-noir-180.png', './icon-noir-192.png', './icon-blanc-180.png', './icon-blanc-192.png', './manifest-blanc.webmanifest', './logo-mark.png'];
const CDN = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js';

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    // Chaque fichier séparément : un échec n'empêche pas de garder les autres
    await Promise.all(CORE.map(u => c.add(u).catch(() => {})));
    await fetch(CDN, { mode: 'no-cors' }).then(r => c.put(CDN, r)).catch(() => {});
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('délai')), ms))]);
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === self.location.origin;
  if (!same && url.href !== CDN) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    if (!same) {
      const hit = await c.match(CDN);
      if (hit) return hit;
      const r = await fetch(req); c.put(CDN, r.clone()); return r;
    }
    try {
      const r = await withTimeout(fetch(req.mode === 'navigate' ? new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' }) : new Request(req, { cache: 'no-cache' })), 5000); // toujours revalider auprès du serveur
      if (r && r.ok) c.put(req, r.clone());
      return r;
    } catch (err) {
      return (await c.match(req)) || (await c.match(req, { ignoreSearch: true }))
        || (req.mode === 'navigate' ? (await c.match('./index.html')) || (await c.match('./')) : null)
        || Response.error();
    }
  })());
});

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
