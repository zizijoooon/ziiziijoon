// Retire the previous game's service worker and its caches on upgrade.
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  const keys = await caches.keys();
  await Promise.all(keys.filter(k => k.startsWith('zeynab-journey-')).map(k => caches.delete(k)));
  await self.clients.claim();
  await self.registration.unregister();
})()));
