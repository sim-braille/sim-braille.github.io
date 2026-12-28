// Hanya aset aplikasi yang disimpan. Data dari API tidak pernah di-cache. Naikkan nama tiap rilis.
const CACHE = 'braille-1.1.0';
const ASSETS = ['./', 'index.html', 'config.js', 'ui.js', 'css/variables.css', 'css/app.css', 'js/storage.js', 'js/api.js', 'js/list.js', 'js/modules/auth.js', 'js/modules/catalog.js', 'js/modules/more.js', 'js/modules/app.js', 'manifest.webmanifest', 'icon.svg'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
});
