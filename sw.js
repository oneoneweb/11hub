/* Offline app shell only. Never cache vaults, backups, external sites or arbitrary requests.
   Release maintainers: update RELEASE for each new deployment. Relative scope supports
   GitHub Pages project paths and localhost without changing source URLs. */
'use strict';
const RELEASE = '1.2.0';
const PREFIX = '11hub-shell:' + self.registration.scope + ':';
const CACHE = PREFIX + RELEASE;
const FILES = ['./', 'index.html', 'css/style.css', 'js/config.js', 'js/crypto.js',
  'js/storage.js', 'js/ui.js', 'js/pwa.js', 'js/app.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png'];
const urls = new Set(FILES.map(path => new URL(path, self.registration.scope).href));
self.addEventListener('install', event => {
  // Cache a complete release atomically. Do not interrupt an open unlocked vault.
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll([...urls].map(url => new Request(url, {cache: 'reload'})));
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(PREFIX) && name !== CACHE) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  // Only serve the explicit static allowlist, with exact URLs and no query strings.
  if (request.method !== 'GET' || !urls.has(request.url)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return (await cache.match(request.url)) || fetch(request);
  })());
});
