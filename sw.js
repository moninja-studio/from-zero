// يخلي اللعبة تنثبت وتفتح بدون نت: النت أول دايم (عشان التحديث يوصل)، والمحفوظ إذا ما فيه نت
const C = 'from-zero', key = r => r.url.split('?')[0];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.add('./')).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => { const r = e.request; if (r.method !== 'GET' || r.headers.has('range') || !r.url.startsWith(self.registration.scope)) return;
  e.respondWith(fetch(r).then(a => { if (a.status === 200) { const b = a.clone(); e.waitUntil(caches.open(C).then(c => c.put(key(r), b)).catch(() => {})); } return a; }, async x => { const a = await caches.match(key(r)); if (a) return a; throw x; })); });
