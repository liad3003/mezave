// Keeps the app shell, the Firebase SDK and the fonts on the phone so the app opens without a connection.
// Data sync itself is handled by Firestore's own offline cache, not here.
const CACHE = 'mezave-v1';
const SHELL = ['./', './index.html', './config.js', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});

const keep = (req, res) => {
  if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
  return res;
};

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    // Own files: network first so updates arrive, cached copy when offline.
    e.respondWith(fetch(req).then((r) => keep(req, r)).catch(() => caches.match(req, { ignoreSearch: true })));
  } else if (url.hostname === 'www.gstatic.com' || url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    // Versioned SDK files and fonts: cache first.
    e.respondWith(caches.match(req).then((m) => m || fetch(req).then((r) => keep(req, r))));
  }
});
