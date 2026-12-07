// Offline cache: app shell (cache-first, updated in background) + CDN libs & piano samples.
const VERSION = 'webpiano-v1';
const SHELL = [
  './', 'index.html', 'css/style.css', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png',
  'js/app.js', 'js/audio.js', 'js/keyboard.js', 'js/theory.js', 'js/score.js', 'js/musicxml.js',
  'js/capella.js', 'js/zip.js', 'js/demos.js', 'js/trainer.js', 'js/tools.js',
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION && k !== 'webpiano-ext').map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const external = url.origin !== location.origin;
  if (external && !/cdn\.jsdelivr\.net|tonejs\.github\.io/.test(url.host)) return;
  const cacheName = external ? 'webpiano-ext' : VERSION;
  e.respondWith(caches.open(cacheName).then(async (cache) => {
    const hit = await cache.match(e.request, { ignoreSearch: !external });
    const net = fetch(e.request).then((res) => {
      if (res.ok) cache.put(e.request, res.clone());
      return res;
    }).catch(() => hit);
    if (hit) { if (!external) e.waitUntil(net); return hit; }
    return net;
  }));
});
