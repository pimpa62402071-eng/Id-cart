// แคชตัวแอปและตัวอ่านบัตร เพื่อให้เปิดได้แม้ไม่มีอินเทอร์เน็ต (หลังเปิดครั้งแรกแล้ว)
const CACHE = 'idcheck-v22';
const APP = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './firebase-config.js', './sched.js', './sched.css', './schedule.html'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(APP)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const isCdn = /cdn\.jsdelivr\.net|www\.gstatic\.com|fonts\.(googleapis|gstatic)\.com/.test(url.host);
  if (isCdn) {
    // ไฟล์จาก CDN มีเลขเวอร์ชันตายตัว: ใช้แคชก่อน
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok || res.type === 'opaque') { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }
      return res;
    })));
  } else if (url.origin === location.origin) {
    // ตัวแอป: ใช้เวอร์ชันใหม่จากเน็ตก่อน ถ้าไม่มีเน็ตใช้แคช
    e.respondWith(fetch(req).then(res => {
      if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }
      return res;
    }).catch(() => caches.match(req, {ignoreSearch: true}).then(r => r || caches.match('./index.html'))));
  }
});
