/*
 * Service worker: makes the game work offline and keeps it up to date.
 * - The app shell is cached on install.
 * - Online, every file is fetched from the network first (revalidating the
 *   browser's HTTP cache, so unchanged files are a cheap 304) and the copy is
 *   cached. Offline, or if the network is slow, the cached copy is served.
 *   This way a new version shows up as soon as the game loads with a network,
 *   which matters on iOS where home-screen apps rarely restart.
 * Bump VERSION (and APP_VERSION in src/version.js) on every release: the page
 * notices the new worker and reloads itself at a quiet moment.
 */
const VERSION = 'fishy-lagoon-v55';
const NETWORK_WAIT_MS = 2500;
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
  if (url.origin !== location.origin || url.pathname.startsWith('/__') || url.searchParams.has('check')) return;
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const key = req.mode === 'navigate' ? './index.html' : req;
    const fresh = fetch(req, { cache: 'no-cache' }).then((res) => {
      if (res && res.ok && res.type === 'basic') cache.put(key, res.clone());
      return res;
    }).catch(() => null);
    e.waitUntil(fresh);
    // network first, but never wait long: fall back to the cached copy
    const timeout = new Promise((r) => setTimeout(() => r(null), NETWORK_WAIT_MS));
    const res = await Promise.race([fresh, timeout]);
    if (res && res.ok) return res;
    const cached = await cache.match(key, { ignoreSearch: req.mode === 'navigate' });
    if (cached) return cached;
    return (await fresh) || new Response('Offline', { status: 503, statusText: 'Offline' });
  })());
});
