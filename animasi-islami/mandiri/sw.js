// Menyimpan aplikasi di HP agar bisa dibuka tanpa internet. VERSI dan BERKAS diisi oleh bangun.py.
const VERSI = 'animasi-islami-__VERSI__', BERKAS = __BERKAS__;
addEventListener('install', e => e.waitUntil(caches.open(VERSI).then(c => c.addAll(BERKAS.map(b => new Request(b, { cache: 'reload' })))).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('animasi-islami-') && n != VERSI).map(n => caches.delete(n)))).then(() => clients.claim())));
addEventListener('fetch', e => { if (e.request.method != 'GET' || !e.request.url.startsWith(registration.scope)) return; e.respondWith(caches.open(VERSI).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request))); });
