/* Service worker: game tetap bisa dibuka tanpa internet setelah sekali dibuka. */
const CACHE = 'tahfidz-juz30-v2';
const FILES = ['./', 'index.html', 'config.js', 'css/style.css', 'js/data-juz30.js', 'js/quiz.js', 'js/store.js', 'js/online.js', 'js/app.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Apps Script (papan peringkat) & audio selalu langsung ke internet
  if (/script\.google|googleusercontent|everyayah/.test(url.hostname)) return;
  const isFont = /fonts\.(googleapis|gstatic)\.com/.test(url.hostname);
  if (url.origin !== location.origin && !isFont) return;
  // Ambil dari cache dulu, lalu perbarui di belakang layar.
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req, { ignoreSearch: url.origin === location.origin });
    const net = fetch(req).then(res => { if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  }));
});
