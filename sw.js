/*
 * Service worker: makes the game work offline.
 * - The app shell is cached on install.
 * - Every other same-origin file (all the game's modules) is served from the
 *   cache and refreshed in the background ("stale while revalidate"), so an
 *   update arrives on the next launch and the game never waits for the network.
 * Bump VERSION to drop old caches.
 */
const VERSION = 'fishy-lagoon-v10';
const SHELL = ['./', './index.html', './styles.css', './src/main.js', './manifest.webmanifest', './icons/icon-192.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// The page sends the list of files it has already loaded (all the game's
// modules), so the very first visit is enough to play offline afterwards.
self.addEventListener('message', (e) => {
  if (e.data?.type !== 'precache' || !Array.isArray(e.data.urls)) return;
  const urls = e.data.urls.filter((u) => {
    try {
      const url = new URL(u, self.location.href);
      return url.origin === self.location.origin && !url.pathname.startsWith('/__');
    } catch { return false; }
  }).map((u) => new URL(u, self.location.href).pathname);
  e.waitUntil(caches.open(VERSION).then((c) => Promise.all(urls.map((u) => c.add(u).catch(() => null)))));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || url.pathname.startsWith('/__')) return;
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const key = req.mode === 'navigate' ? './index.html' : req;
    const cached = await cache.match(key, { ignoreSearch: req.mode === 'navigate' });
    const fresh = fetch(req).then((res) => {
      if (res && res.ok && res.type === 'basic') cache.put(key, res.clone());
      return res;
    }).catch(() => null);
    if (cached) { e.waitUntil(fresh); return cached; }
    const res = await fresh;
    return res || new Response('Offline', { status: 503, statusText: 'Offline' });
  })());
});
