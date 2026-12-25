// Network first, so new cards reach installed apps; the cache is only the offline fallback.
const CACHE = 'ishshkolot-shell-v2';
const SHELL = ['./', './index.html', './manifest.json', './favicon-32.png', './icons/icon-192.png', './icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(n => Promise.all(n.filter(k => k.startsWith('ishshkolot-') && k !== CACHE).map(k => caches.delete(k))))
  .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const q = e.request;
  if (q.method !== 'GET' || new URL(q.url).origin !== location.origin || q.headers.has('range')) return;
  e.respondWith(fetch(q).then(res => {
    if (res.status === 200) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(q, copy)); }
    return res;
  }).catch(() => caches.match(q).then(hit => hit || Response.error())));
});
