/* Keeps the app and every map area already viewed available offline. */
const APP = 'hunter-app-1', DATA = 'hunter-data-1', PICS = 'hunter-pics-1', MAX = 4000;
const FILES = ['./', 'index.html', 'app.css', 'pins.js', 'map.js', 'finds.js', 'trophies.js', 'app.js', 'worker.js', 'sift.js', 'locate-core.js', 'plan.js', 'roads.bin', 'barlow-600.woff2', 'barlow-700.woff2', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(APP).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('hunter-') && ![APP, DATA, PICS].includes(n)).map(n => caches.delete(n)))).then(() => self.clients.claim())); });

let added = 0;
async function trim() { const c = await caches.open(PICS), k = await c.keys(); if (k.length > MAX) await Promise.all(k.slice(0, k.length - MAX + 400).map(r => c.delete(r))); }
async function cacheFirst(req) {
  const c = await caches.open(PICS), hit = await c.match(req); if (hit) return hit;
  const r = await fetch(req); if (r.ok) { await c.put(req, r.clone()); if (++added % 200 === 0) trim(); } return r;
}
async function netFirst(req, name) {
  const c = await caches.open(name);
  try { const r = await fetch(req); if (r.ok) c.put(req, r.clone()); return r; } catch (e) { const hit = await c.match(req, { ignoreSearch: name === APP }); if (hit) return hit; throw e; }
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  if (u.origin === location.origin) e.respondWith(netFirst(e.request, APP));
  else if (/\.(jpg|png|webp)$/.test(u.pathname) || u.pathname === '/staticmap') e.respondWith(cacheFirst(e.request));
  else if (/\.json$/.test(u.pathname)) e.respondWith(netFirst(e.request, DATA));
});
