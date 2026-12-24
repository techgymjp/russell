// 電波がないときも遊べるようにする。つながっている間は、いつも最新のファイルを使う
const NAME = 'russell-1';
const FILES = ['./', 'css/style.css', 'vendor/three.module.min.js', 'manifest.webmanifest', 'img/icon-192.png',
  ...['main', 'config', 'stages', 'physics', 'world', 'bend', 'train', 'textures', 'fx', 'audio', 'music', 'i18n', 'native', 'ads', 'ads-config', 'build-info'].map((n) => `js/${n}.js`)];
self.addEventListener('install', (e) => e.waitUntil(caches.open(NAME).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'no-cache' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('russell-') && k !== NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const cache = await caches.open(NAME);
    try {
      const res = await fetch(e.request.url, { cache: 'no-cache' }); // 変わっていなければ中身は送られてこない
      if (res.ok) e.waitUntil(cache.put(e.request, res.clone()));
      return res;
    } catch (err) {
      const hit = await cache.match(e.request, { ignoreSearch: true });
      if (hit) return hit;
      throw err;
    }
  })());
});
