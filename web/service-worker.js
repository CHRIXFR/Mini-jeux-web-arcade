const CACHE_VERSION = 'arcade-web-v2-2';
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
      await cache.addAll(await getPrecacheUrls());
      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((key) => key.startsWith('arcade-web-') && key !== CACHE_VERSION).map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(
    (async () => {
      const cached = await caches.match(event.request);
      if (cached) return cached;
      try {
        const response = await fetch(event.request);
        if (response.ok) (await caches.open(CACHE_VERSION)).put(event.request, response.clone());
        return response;
      } catch (_error) {
        if (event.request.mode === 'navigate') return caches.match('./index.html');
        throw _error;
      }
    })()
  );
});
