// Cache the app shell so Echos opens instantly (and offline) once installed.
const CACHE = 'echos-v14';
const IMG = 'echos-img';   // copertine di YouTube/Spotify/Google: restano anche offline
const SHELL = ['./', 'index.html', 'styles.css', 'app.js', 'favicon.png', 'icon-192.png', 'icon-512.png', 'logo-wide.png', 'manifest.webmanifest'];
const IMG_HOSTS = /(^|\.)(ytimg\.com|ggpht\.com|googleusercontent\.com|scdn\.co|spotifycdn\.com)$/;
const IMG_MAX = 600;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== IMG).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

async function trimImages(c) {
  const keys = await c.keys();
  for (const k of keys.slice(0, Math.max(0, keys.length - IMG_MAX))) await c.delete(k);
}
// Copertine: prima dalla cache (veloce e offline), altrimenti dalla rete e poi salvate.
// Si salvano solo risposte CORS (quelle "opache" occuperebbero tantissimo spazio).
async function coverImage(req) {
  const c = await caches.open(IMG), key = req.url;
  const hit = await c.match(key);
  if (hit) return hit;
  try {
    const r = await fetch(key, { mode: 'cors', credentials: 'omit' });
    if (r.ok) { c.put(key, r.clone()); if (Math.random() < .05) trimImages(c); }
    return r;
  } catch {
    return fetch(req);
  }
}

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (e.request.destination === 'image' && IMG_HOSTS.test(url.hostname)) return e.respondWith(coverImage(e.request));
  if (url.origin !== location.origin) return;
  // Network first for our own files (always fresh when online), cache as fallback. Never touch API calls.
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html')))
  );
});
