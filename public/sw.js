// sw.js — giúp Học Bàn mở lại được khi mất mạng (lớp học wifi yếu, học ở nhà bị rớt mạng).
// Cách làm: có mạng thì LUÔN lấy bản mới nhất (network-first) và lưu một bản sao; mất mạng thì dùng bản sao đã lưu.
// Vì vậy thầy cô sửa học liệu xong, học sinh có mạng là thấy ngay – không bị "kẹt" bản cũ.
const CACHE = 'hoc-ban-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('hoc-ban-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Puppy AI & giọng máy chủ: luôn cần mạng, không lưu
  if (/\/api\/(puppy|tts)/.test(url.pathname)) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok && res.type === 'basic') { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {}); }
        return res;
      })
      .catch(async () => {
        const hit = await caches.match(req, { ignoreSearch: req.mode === 'navigate' });
        if (hit) return hit;
        if (req.mode === 'navigate') return (await caches.match(new URL('./', self.registration.scope).href)) || (await caches.match(new URL('index.html', self.registration.scope).href)) || Response.error();
        return Response.error();
      }),
  );
});
