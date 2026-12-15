/* DevKnife service worker: keeps every file in a cache so the app opens offline. */
const CACHE = 'devknife-v1';
const FILES = [
  './', 'index.html', 'styles.css', 'icon.svg', 'manifest.webmanifest',
  'i18n.js', 'ui.js', 'tools.js', 'app.js',
  'lib/encode.js', 'lib/json.js', 'lib/diff.js', 'lib/jwt.js', 'lib/time.js', 'lib/cron.js',
  'lib/hash.js', 'lib/color.js', 'lib/numbase.js', 'lib/textcase.js', 'lib/regex.js', 'lib/detect.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Network first for the page itself (so updates show), cache first for everything else.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put('index.html', copy));
      return res;
    }).catch(() => caches.match('index.html')));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return res;
  })));
});
