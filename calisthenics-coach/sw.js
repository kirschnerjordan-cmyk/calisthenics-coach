// Offline support. Pages are fetched fresh when the network is there and served from the cache when it is not or is very slow.
// Hashed assets and versioned exercise visuals (fig/) never change, so they are served from the cache first.
const CACHE = 'goalrep-v14';
const SHELL = ['./', './manifest.webmanifest', './icon.svg', './third-party-licenses.txt'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const keep = res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return res; };
  if (url.pathname.includes('/assets/') || url.pathname.includes('/fig/')) {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(keep)));
  } else {
    // On a slow connection, show the saved copy after 4 seconds; the fresh one still updates the cache for next time.
    const fresh = fetch(e.request).then(keep);
    const saved = () => caches.match(e.request).then(hit => hit || caches.match('./'));
    const slow = new Promise(res => setTimeout(res, 4000)).then(saved).then(hit => hit || fresh);
    e.respondWith(Promise.race([fresh, slow]).catch(saved));
  }
});
