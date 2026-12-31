const CACHE_VERSION = 'arcade-web-v2-10';
const MANIFEST_URL = './app/precache-manifest.json';

async function getPrecacheUrls() {
  const response = await fetch(MANIFEST_URL, { cache: 'no-cache' });
  if (!response.ok) throw new Error('Precache manifest unavailable');
  const manifest = await response.json();
  if (!Array.isArray(manifest.files)) throw new Error('Invalid precache manifest');
  return [MANIFEST_URL, ...manifest.files];
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_VERSION);
      const urls = await getPrecacheUrls();
      await cache.addAll(urls.map((url) => new Request(url, { cache: 'reload' })));
      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key !== CACHE_VERSION && (key.startsWith('arcade-web-') || key.startsWith('arcade-core-')))
          .map(async (key) => {
            // Plusieurs sites Pages peuvent partager une origine.
            if (await caches.match('./index.html', { cacheName: key })) await caches.delete(key);
          })
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_VERSION);
      const cached = await cache.match(event.request);
      if (cached) return cached;
      try {
        const response = await fetch(event.request);
        if (response.ok) cache.put(event.request, response.clone());
        return response;
      } catch (_error) {
        if (event.request.mode === 'navigate') return cache.match('./index.html');
        throw _error;
      }
    })()
  );
});
