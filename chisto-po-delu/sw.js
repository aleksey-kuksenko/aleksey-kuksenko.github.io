/* Чисто и по делу: versioned offline application shell. No order data is cached here. */
const BUILD = "1b248b5493e220ac";
const ASSETS = ["./THIRD_PARTY_LICENSES.txt","./apartment-model-realistic.webp","./app.css","./app.js","./icon-192.png","./icon-512.png","./icon.svg","./index.html","./kitchen-care.webp","./literata-cyrillic-wght-normal.woff2","./literata-latin-wght-normal.woff2","./manifest.webmanifest","./onest-cyrillic-wght-normal.woff2","./onest-latin-wght-normal.woff2"];
const SCOPE = self.registration.scope;
const PREFIX = 'chistosmeta-cache-' + encodeURIComponent(new URL(SCOPE).pathname) + '-';
const CACHE = PREFIX + BUILD;
const URLS = ASSETS.map(path => new URL(path, SCOPE).href);
const KNOWN = new Set(URLS);
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(URLS)));
  // Keep an updated worker waiting until the user chooses to reload.
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') event.waitUntil(self.skipWaiting());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate' && url.href.startsWith(SCOPE)) {
    event.respondWith(fetch(request).catch(async () => {
      const cache = await caches.open(CACHE);
      const shell = await cache.match(new URL('./index.html', SCOPE).href);
      return shell || Response.error();
    }));
    return;
  }
  url.search = '';
  if (!KNOWN.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return (await cache.match(url.href)) || fetch(request);
  })());
});
