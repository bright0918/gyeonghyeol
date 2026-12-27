// 한 번 열면 인터넷이 없어도 열린다. 파일을 고치면 V를 바꾼다(도구/올리기전검사.py가 자동으로 바꾼다).
const V = 'gh-023bb6f5d3';
const FILES = ['./', 'index.html', 'css/app.css', 'manifest.webmanifest', 'js/app.js', 'js/body.js', 'js/store.js', 'js/ui.js', 'js/alarm.js', ...['meridian', 'point', 'ways', 'find', 'write', 'saam', 'records', 'timer', 'tables', 'quiz', 'settings'].map(f => `js/features/${f}.js`), 'vendor/three.module.min.js', 'vendor/OrbitControls.js', 'data/data.json', 'data/tint.bin', 'data/paint.webp', ...['skin', 'bone', 'muscle', 'vessel', 'organ'].map(f => `data/${f}.bin`), 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('gh-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
// 타이머 알림을 누르면 앱을 연다
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(c => c[0] ? c[0].focus() : self.clients.openWindow('./'))); });
self.addEventListener('fetch', e => { if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return; e.respondWith(caches.open(V).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request))); });
