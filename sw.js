const CACHE = 'rb-v34';
const FILES = [
  './', './index.html', './manifest.json', './icon.svg',
  './assets/icon-192.png', './assets/icon-512.png', './assets/icon-180.png',
  './js/voice-data.js', './js/stats.js', './js/core.js', './js/music.js', './js/audio.js', './js/art.js', './js/missions.js', './js/jobs.js', './js/below.js', './js/main.js'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE)
      .then(function (cache) { return cache.addAll(FILES.map(function (f) {
        return new Request(f, { cache: 'no-cache' }); // питаємо сервер про кожен файл: старе не потрапить, а незмінене не качаємо вдруге
      })); })
      .then(function () { return self.skipWaiting(); })
  );
});

// Сусідні ігри живуть на тій самій адресі, тож чистимо лише свої старі кеші.
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('rb-') === 0 && k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  if (/\/v1\//.test(url.pathname)) return; // у попередньої версії свій sw.js і свій кеш
  e.respondWith(
    caches.match(e.request, { ignoreSearch: e.request.mode === 'navigate' }).then(function (cached) {
      if (cached) return cached;
      return fetch(e.request).then(function (res) {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(e.request, copy); });
        }
        return res;
      });
    })
  );
});
