const CACHE_NAME = 'ihih-pwa-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE_NAME));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  // Network-first pass-through so Supabase & TMDB stay always fresh
  if (event.request.method !== 'GET') return;
  event.respondWith(fetch(event.request));
});
