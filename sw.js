// S Life offline support. Bump VERSION when shipping a new build.
const VERSION = 's-life-v7';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png', 'fonts/jetbrains-mono-latin.woff2'].concat(["abductor", "adductor", "bbrow", "bench", "cablecurl", "cablefly", "cablerow", "calfm", "chestpress", "crunch", "cycle", "dbbench", "dbcurl", "dbpress", "dbrow", "deadlift", "dip", "elliptical", "facepull", "goblet", "hammer", "hipthrust", "incbench", "latraise", "legext", "legpress", "legraise", "lunge", "lyingcurl", "ohp", "pecdeck", "plank", "pulldown", "pullup", "pushdown", "pushup", "rdl", "rowerg", "rowm", "run", "seatcurl", "shpress", "smith", "squat", "stairs", "walk"].map(k => 'ex/' + k + '-0.jpg'));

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

  // App files: network first so updates arrive, cache when offline.
  e.respondWith(
    fetch(req)
      .then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || caches.match('index.html')))
  );
});
