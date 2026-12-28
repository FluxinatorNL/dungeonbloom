/* Offline play: answer from the cache, refresh the cache in the background. */
const CACHE = 'dungeonbloom-1';
const FILES = ['./', 'index.html', 'css/style.css', 'manifest.webmanifest', 'icons/title.webp', 'icons/logo.webp', 'icons/icon-192.png', ...['data', 'engine', 'core', 'art', 'audio', 'arena', 'ui'].map(f => `js/${f}.js`)];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('dungeonbloom-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const own = e.request.url.startsWith(self.registration.scope), font = /fonts\.(googleapis|gstatic)\.com/.test(e.request.url);
  if (!own && !font) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request), net = fetch(e.request).then(r => { if (r.ok || r.type === 'opaque') c.put(e.request, r.clone()); return r; });
    if (hit) { net.catch(() => {}); return hit; }
    return net;
  }));
});
