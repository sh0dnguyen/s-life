// S Life offline support. Bump VERSION when shipping a new build.
const VERSION = 's-life-v18';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Google Fonts: cache first, they never change.
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(VERSION).then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok || res.type === 'opaque') c.put(req, res.clone());
      return res;
    }));
    return;
  }

  if (url.origin !== location.origin) return;

  // App files: network first so updates arrive, but fall back to the saved copy
  // when offline or when the network takes longer than 2.5 s (weak gym signal).
  const net = fetch(req);
  e.waitUntil(net.then(r => { if (r.ok) { const copy = r.clone(); return caches.open(VERSION).then(c => c.put(req, copy)); } }).catch(() => {}));
  const saved = () => caches.match(req, { ignoreSearch: true }).then(hit => hit || (req.mode === 'navigate' ? caches.match('index.html') : undefined));
  const slow = new Promise(r => setTimeout(r, 2500, null));
  e.respondWith(Promise.race([net.catch(() => null), slow]).then(async r => r || (await saved()) || net));
});
