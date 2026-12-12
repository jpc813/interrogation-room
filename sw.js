// Interrogation Room service worker: cache-first so the app reopens offline.
// The page and its CDN dependencies (MediaPipe JS + WebAssembly, the face model,
// OpenCV.js, fonts) are cached the first time they load online.
const CACHE = 'interrogation-room-v3';
const CORE = ['./', './index.html', './how.html', './cv-worker.js'];
const CDN_HOSTS = [
  'cdn.jsdelivr.net',
  'storage.googleapis.com',
  'docs.opencv.org',
  'fonts.googleapis.com',
  'fonts.gstatic.com',
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  if (!sameOrigin && !CDN_HOSTS.includes(url.hostname)) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (sameOrigin) {
      // our own files: network first so new deploys show up immediately; cache when offline
      try {
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        return res;
      } catch (err) {
        return (await cache.match(req, { ignoreSearch: true })) ||
               (req.mode === 'navigate' && await cache.match('./index.html')) ||
               Response.error();
      }
    }
    // CDN files (model, WebAssembly, OpenCV.js, fonts) never change at a pinned version: cache first
    const hit = await cache.match(req);
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok || res.type === 'opaque') cache.put(req, res.clone());
    return res;
  })());
});
