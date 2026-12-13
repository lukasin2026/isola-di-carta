const CACHE_NAME = 'isola-di-carta-v7.1';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/hero_island.svg',
  './assets/companion_kiki.svg',
  './assets/island_comics.svg',
  './assets/island_origami.svg',
  './assets/island_lighthouse.svg',
  './assets/island_treehole.svg',
  './assets/world3d/plaza_diorama.webp',
  './assets/world3d/road_zone_1.webp',
  './assets/world3d/road_zone_2.webp',
  './assets/world3d/road_zone_3.webp',
  './assets/world3d/mascot_pieghetta_3d.webp',
  './assets/world3d/mascot_gufo_3d.webp',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => undefined)
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Never intercept Google Apps Script or Drive sync requests
  if (
    url.hostname.includes('script.google.com') ||
    url.hostname.includes('script.googleusercontent.com') ||
    url.hostname.includes('googleapis.com')
  ) {
    return;
  }

  // Network-first for navigation/HTML so updates arrive immediately, cache fallback offline
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(request, clone)).catch(() => undefined);
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Cache-first for same-origin static assets
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((res) => {
            if (res.ok) {
              const clone = res.clone();
              caches.open(CACHE_NAME).then((c) => c.put(request, clone)).catch(() => undefined);
            }
            return res;
          })
      )
    );
  }
});
