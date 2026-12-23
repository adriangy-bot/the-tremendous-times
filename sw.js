/* ============================================================================
   THE TREMENDOUS TIMES — Offline-Ready Service Worker
   - Cache-first for local images/icons (fast repeat loads + offline reading)
   - Network-first for HTML/CSS/JS/JSON (fresh daily news online, cached offline)
   ============================================================================ */

const SHELL_CACHE = 'ttt-shell-v1';
const RUNTIME_CACHE = 'ttt-runtime-v1';

const PRECACHE_URLS = [
  './',
  './index.html',
  './awards.html',
  './404.html',
  './manifest.webmanifest',
  './favicon.svg',
  './images/icons/icon-192.png',
  './images/icons/icon-512.png',
  './articles.json',
  './editions/index.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) =>
      Promise.allSettled(
        PRECACHE_URLS.map((url) =>
          fetch(url, { cache: 'reload' }).then((res) => {
            if (res && res.ok) return cache.put(url, res);
            return null;
          })
        )
      )
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith('ttt-') && k !== SHELL_CACHE && k !== RUNTIME_CACHE)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const pathname = url.pathname;
  const isLocalImage =
    pathname.includes('/images/photos/') ||
    pathname.includes('/images/awards/') ||
    pathname.includes('/images/icons/') ||
    pathname.endsWith('/favicon.svg') ||
    pathname.endsWith('/og-cover.jpg');

  if (isLocalImage) {
    // Cache-first for static photos and icons
    event.respondWith(
      caches.match(req, { ignoreSearch: true }).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((networkRes) => {
          if (networkRes && networkRes.ok && networkRes.status === 200) {
            const clone = networkRes.clone();
            caches.open(RUNTIME_CACHE).then((c) => c.put(req, clone)).catch(() => {});
          }
          return networkRes;
        });
      })
    );
    return;
  }

  // Network-first for HTML, CSS, JS, and daily JSON editions
  event.respondWith(
    fetch(req)
      .then((networkRes) => {
        if (networkRes && networkRes.ok && networkRes.status === 200) {
          const clone = networkRes.clone();
          caches.open(RUNTIME_CACHE).then((c) => c.put(req, clone)).catch(() => {});
        }
        return networkRes;
      })
      .catch(async () => {
        const cachedExact = await caches.match(req, { ignoreSearch: true });
        if (cachedExact) return cachedExact;
        if (req.mode === 'navigate') {
          const fallback = await caches.match('./index.html', { ignoreSearch: true });
          if (fallback) return fallback;
        }
        return new Response('Offline — please reconnect to load the latest edition of The Tremendous Times.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
      })
  );
});
