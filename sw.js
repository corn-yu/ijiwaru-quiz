// つながるときは最新版、つながらないときは保存した版を使う
// 変えたら、ここの番号と index.html の「第○版」を1つ上げる
const CACHE = 'ijiwaru-quiz-v12';
const FILES = ['./', 'style.css', 'riddles.js', 'riddles2.js', 'words.js', 'facts.js', 'wordgames.js', 'salts.js', 'generator.js', 'battle.js', 'escape.js', 'raids.js', 'endings.js', 'app.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return r;
  }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || Response.error()));
});
