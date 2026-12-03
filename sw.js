// Calora's service worker: lets the app open without a connection, for example from the Home Screen on a plane.
// It keeps one thing, the app page itself, and always tries the network first so you get the newest version.
// Everything else (your account, sync, AI, payments, the admin panel) goes straight to the network as usual.
const CACHE = 'calora-app-v1', APP = ['/', '/index.html'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.add('/')).catch(() => {})); self.skipWaiting() });
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
  await self.clients.claim()
})()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || r.mode !== 'navigate' || u.origin !== location.origin || !APP.includes(u.pathname)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    try { // a very slow connection falls back to the saved copy after 6 seconds
      const res = await Promise.race([fetch(r), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 6000))]);
      if (res.ok) c.put('/', res.clone());
      return res
    } catch (_) { return (await c.match('/')) || Response.error() }
  })())
});
