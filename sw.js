/* Офлайн: сначала сеть (чтобы обновления приходили сразу), без неё или при слабой связи — копия из кэша */
const CACHE = 'dmxpro-v15';
const FILES = ['./', 'index.html', 'qrcode.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'fonts/onest.woff2'];
const URLS = FILES.map(f => new URL(f, self.location).href);

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('dmxpro-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = e.request.url.split(/[?#]/)[0];
  if (e.request.method !== 'GET' || !URLS.includes(url)) return;
  const net = fetch(url, { cache: 'no-cache' }).then(async r => {
    if (!r.ok) throw new Error('http ' + r.status);
    await (await caches.open(CACHE)).put(url, r.clone());
    return r;
  });
  e.waitUntil(net.catch(() => {}));
  const slow = new Promise((res, rej) => setTimeout(rej, 3000));
  e.respondWith(Promise.race([net, slow]).catch(() => caches.match(url).then(hit => hit || net)));
});
