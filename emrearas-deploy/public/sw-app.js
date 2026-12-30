const CACHE_NAME = 'emre-portal-app-v3';
const SHELL_ASSETS = [
  '/app',
  '/css/tokens.css',
  '/css/app.css',
  '/js/app.js',
  '/assets/logo-ea.png',
  '/assets/favicon.png',
  '/assets/icon-192.png',
  '/assets/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .then(() => self.skipWaiting())
      .catch(() => {})
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  // Never cache API calls or dynamic uploads
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/uploads/')) return;

  if (event.request.mode === 'navigate' && url.pathname.startsWith('/app')) {
    event.respondWith(
      fetch(event.request).catch(() => caches.match('/app'))
    );
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res.ok && SHELL_ASSETS.includes(url.pathname)) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});
