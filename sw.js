// Service Worker real para Planos Interactivos — Smurfit Westrock
// Estrategia: Network-First con respaldo automático en caché para funcionar 100% offline.
const CACHE_NAME = 'planos-sw-v4';

// Recursos base que se guardan al instalar para abrir la app sin internet
const PRECACHE_URLS = [
  './',
  './index.html',
  './SW_LOGO_2COL.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.allSettled(PRECACHE_URLS.map((url) => cache.add(url))))
      .then(() => self.skipWaiting())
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
  const req = event.request;
  if (req.method !== 'GET') return;

  // No cachear llamadas a la API de Google Apps Script (las imágenes ya se guardan en IndexedDB)
  if (req.url.includes('script.google.com') || req.url.includes('script.googleusercontent.com')) {
    return;
  }

  event.respondWith(
    fetch(req)
      .then((res) => {
        // Guardar en caché tanto archivos locales como Tailwind CDN / Google Fonts
        if (res && (res.status === 200 || res.type === 'opaque')) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
  );
});