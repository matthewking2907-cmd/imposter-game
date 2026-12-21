// Viral Gamesbox's service worker: keeps the game's files so it plays with no signal. Opens from the saved copy straight
// away and fetches a fresh one in the background for next time. Change VERSION when the files change.
const VERSION = 'gamesbox-12';
const FILES = ['./', './index.html', './common.css', './imposter.html', './game.js', './words.js', './twenty.html', './twenty-art.js', './twenty-real.js', './twenty-photos.js', './twenty-photo.js', './twenty.js', './manifest.json', './face.svg', './icon.svg', './icon-192.png', './icon-512.png',
  './apple-touch-icon.png', './fonts/nunito.woff2'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)));
  self.skipWaiting();
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((names) => Promise.all(names.filter((n) => n !== VERSION).map((n) => caches.delete(n)))));
  self.clients.claim();
});
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(caches.open(VERSION).then(async (cache) => {
    const hit = await cache.match(event.request, { ignoreSearch: true });
    const update = fetch(event.request).then((res) => { if (res.ok) cache.put(event.request, res.clone()); return res; }).catch(() => null);
    return hit || (await update) || cache.match('./index.html');
  }));
});
