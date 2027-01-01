/* SnapLoop Booth - service worker. Naikkan CACHE_VERSION setiap rilis. */
const CACHE_PREFIX = 'snaploop-booth-';
const CACHE_VERSION = 'v1';
const CACHE_NAME = CACHE_PREFIX + CACHE_VERSION;

const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/tokens.css',
  './css/base.css',
  './css/themes.css',
  './css/booth.css',
  './css/editor.css',
  './js/config.js',
  './js/events.js',
  './js/state.js',
  './js/monetization.js',
  './js/i18n.js',
  './js/gate.js',
  './js/storage.js',
  './js/audio.js',
  './js/flash.js',
  './js/camera.js',
  './js/filters.js',
  './js/layouts.js',
  './js/frames.js',
  './js/stickers.js',
  './js/editor.js',
  './js/live-video.js',
  './js/export.js',
  './js/thermal.js',
  './js/share.js',
  './js/app.js',
  './icons/icon-192.svg',
  './icons/icon-512.svg'
];

const STATIC_EXT = /\.(?:html|css|js|svg|png|jpe?g|webp|gif|woff2|mp3|wav|webmanifest)$/i;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Satu per satu: file yang belum ada tidak menggagalkan instalasi.
    await Promise.allSettled(APP_SHELL.map(async (url) => {
      const response = await fetch(url, { cache: 'reload' });
      if (response.ok) await cache.put(url, response);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    // Hanya cache milik app ini; origin github.io dipakai banyak repo.
    await Promise.all(names
      .filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || request.headers.has('range')) return;

  const url = new URL(request.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
  if (url.origin !== self.location.origin) return;
  if (!url.href.startsWith(self.registration.scope)) return;

  const isPage = request.mode === 'navigate';
  if (!isPage && !STATIC_EXT.test(url.pathname)) return;

  event.respondWith(staleWhileRevalidate(event, request, isPage));
});

async function staleWhileRevalidate(event, request, isPage) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request, { ignoreSearch: isPage });

  const network = fetch(request).then(async (response) => {
    const cacheControl = response.headers.get('cache-control') || '';
    if (response.ok && response.type === 'basic' && !/no-store/i.test(cacheControl)) {
      // Buang query halaman agar cache tidak menumpuk.
      const key = isPage ? request.url.split('?')[0] : request;
      try {
        await cache.put(key, response.clone());
      } catch (_) { /* kuota penuh */ }
    }
    return response;
  });

  if (cached) {
    event.waitUntil(network.catch(() => {}));
    return cached;
  }

  try {
    return await network;
  } catch (err) {
    if (isPage) {
      const fallback = await cache.match('./index.html');
      if (fallback) return fallback;
    }
    return Response.error();
  }
}
