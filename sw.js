/* LazyZhongwen service worker — offline-first. Đổi VER mỗi lần phát hành bản mới. */
const VER = 'lz-v1';
const CORE = ['./', 'index.html', 'tailwind.css', 'manifest.webmanifest'];
const CDN = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net', 'cdnjs.cloudflare.com', 'cdn.tailwindcss.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VER)
    .then(c => Promise.all(CORE.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {}))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== VER).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  // Không bao giờ cache đồng bộ Drive / QR
  if (u.hostname === 'script.google.com' || u.hostname.endsWith('googleusercontent.com') || u.hostname === 'api.qrserver.com') return;
  const same = u.origin === location.origin;
  if (!same && !CDN.includes(u.hostname)) return;
  e.respondWith((async () => {
    const c = await caches.open(VER);
    const hit = await c.match(r, { ignoreSearch: same });
    const net = fetch(r).then(res => {
      if (res && (res.ok || res.type === 'opaque')) c.put(r, res.clone());
      return res;
    }).catch(() => null);
    e.waitUntil(net);
    // stale-while-revalidate: có cache thì trả ngay, bản mới áp dụng ở lần mở sau
    return hit || (await net) || (r.mode === 'navigate' ? await c.match('index.html') : Response.error());
  })());
});
