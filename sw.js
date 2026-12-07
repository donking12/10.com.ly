const CACHE_NAME = 'quran-en-shell-v21';
const SHELL = [
  './',
  './index.html',
  './assets/css/styles.css?v=21',
  './assets/js/app.js?v=21',
  './data/pages.json',
  './data/surahs.json',
  './data/juz.json',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Same-origin requests.
  if (url.origin === location.origin) {
    // Data files change often: network-first, fall back to cache offline.
    if (url.pathname.includes('/data/')) {
      event.respondWith(
        fetch(req).then(resp => {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then(c => c.put(req, copy));
          return resp;
        }).catch(() => caches.match(req))
      );
      return;
    }

    // App shell: cache-first
    event.respondWith(
      caches.match(req).then(cached => cached || fetch(req).then(resp => {
        const copy = resp.clone();
        caches.open(CACHE_NAME).then(c => c.put(req, copy));
        return resp;
      }).catch(() => caches.match('./index.html')))
    );
    return;
  }

  // Quran page images (Blogger): network-first with cache fallback (so updated sizes work)
  if (url.hostname.includes('blogger.googleusercontent.com')) {
    event.respondWith(
      caches.open('quran-pages-v1').then(async (cache) => {
        try {
          const resp = await fetch(req);
          if (resp && resp.ok) cache.put(req, resp.clone());
          return resp;
        } catch (e) {
          const cached = await cache.match(req);
          if (cached) return cached;
          throw e;
        }
      })
    );
  }
});
