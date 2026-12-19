self.addEventListener('push', (event) => {
  let data;
  try {
    data = event.data.json();
  } catch {
    data = { body: 'Open your inbox to read the latest update.' };
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'IBNextStep', {
      body: data.body,
      icon: '/app-192.png',
    }),
  );
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow('/inbox'));
});

const cacheName = 'ibnextstep-static-v1';
const files = ['/offline.html', '/app-192.png', '/app-512.png', '/mask-512.png', '/app-180.png'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(files)));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith('ibnextstep-static-') && name !== cacheName) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin ||
      url.pathname.startsWith('/api') || req.headers.has('Authorization')) return;
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).catch(() => caches.match('/offline.html')));
  } else if (files.includes(url.pathname) || (url.pathname.startsWith('/assets/') &&
             ['script','style','font'].includes(req.destination))) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      const hit = await cache.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok && !res.redirected && !/html/i.test(res.headers.get('content-type')) &&
          !/private|no-store/i.test(res.headers.get('cache-control'))) {
        await cache.put(req, res.clone()).catch(() => {});
      }
      return res;
    })());
  }
});
