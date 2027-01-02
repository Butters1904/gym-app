// Macht die App offline nutzbar. Bei jedem Update die Version hier und in app.js erhöhen.
// Deine Trainingsdaten liegen in der Datenbank des Geräts und werden hier nie angefasst.
const VERSION = '1.18.0';
const CACHE = 'gym-app-' + VERSION;
const FILES = ['./', 'index.html', 'style.css', 'muscles.js', 'exercises.js', 'howto.js', 'logic.js', 'vergleich.js', 'legenden.js', 'coachplan.js', 'trainer.js', 'levels.js', 'coach.js', 'store.js', 'tour.js', 'essen.js', 'essenui.js', 'home.js', 'lebensmittel.js', 'app.js', 'manifest.webmanifest', 'fonts/archivo.woff2', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('gym-app-') && n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('message', (e) => { if (e.data === 'update') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
