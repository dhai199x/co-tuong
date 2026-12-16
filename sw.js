// Bộ nhớ đệm để ứng dụng chạy không cần mạng. Đổi VER khi cập nhật.
const VER = 'cotuong-966c921c9f';
const FILES = ["./", "index.html", "engine.js", "data.js", "content.js", "engine-worker.js", "pikafish.js", "pikafish.wasm", "pikafish-patch.txt", "pikafish-build.txt", "fonts.css", "manifest.webmanifest", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png", "fonts/bvp-400-latin-ext.woff2", "fonts/bvp-400-latin.woff2", "fonts/bvp-400-vietnamese.woff2", "fonts/bvp-600-latin-ext.woff2", "fonts/bvp-600-latin.woff2", "fonts/bvp-600-vietnamese.woff2", "fonts/bvp-800-latin-ext.woff2", "fonts/bvp-800-latin.woff2", "fonts/bvp-800-vietnamese.woff2"];
self.addEventListener('install', e => { e.waitUntil(caches.open(VER).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VER).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).catch(() => caches.match('index.html'))));
});
