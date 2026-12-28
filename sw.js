const CACHE = 'braille-v6';
const FILES = ['./','index.html','katalog.html','form.html','master.html','laporan.html','user.html','pengaturan.html','config.js','app.js','manifest.webmanifest','icon.svg'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !(new URL(e.request.url).origin === location.origin || e.request.url.includes('fonts.g'))) return;
  e.respondWith(fetch(e.request).then(res => {
    if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match(e.request)));
});
