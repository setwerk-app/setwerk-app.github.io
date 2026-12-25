// Setwerk service worker: makes the app installable and fully usable offline.
const VERSION = 'setwerk-app-v26';
// Adressen, die auf setwerk-app.de umziehen (siehe Navigation unten)
const MOVED_FROM = ['setwerk-app.github.io'];
const SHELL = [
  './',
  './index.html',
  './extra.js',
  './account.js',
  './player.js',
  './history.js',
  './i18n.js',
  './mixcheck.js',
  './mixplay.js',
  './backup.js',
  './umzug.js',
  './pro.js',
  './tasten.js',
  './tap.js',
  './wunsch.js',
  './kiste.js',
  './version.json',
  './vendor/jspdf.umd.min.js',
  './vendor/supabase.min.js',
  './manifest.webmanifest',
  '../icons/icon-192.png',
  '../icons/icon-512.png',
  '../icons/icon-maskable-512.png',
  '../icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    await c.addAll(SHELL);
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSION && !k.startsWith('live-kiste-')) await caches.delete(k); // die Live-Kiste hat ihren eigenen Offline-Speicher
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const isPage = req.mode === 'navigate';
  const ours = url.origin === self.location.origin;
  if (!ours) return;
  if (url.search === '?umzug-check') return; // Umzugs-Prüfung (umzug.js) immer direkt übers Netz, nie aus dem Cache

  // App page: network first (so updates arrive), cache as fallback when offline.
  if (isPage) {
    e.respondWith((async () => {
      try {
        const res = await fetch(req);
        // Umzug auf setwerk-app.de: Leitet GitHub die alte Adresse um, zeigen wir hier trotzdem die gespeicherte
        // App – sonst wären Bibliothek und Sets (pro Adresse gespeichert) nicht mehr erreichbar. Die App bietet
        // dann „Daten mitnehmen“ an (umzug.js).
        if (MOVED_FROM.includes(self.location.hostname) && (res.type === 'opaqueredirect' || (res.status >= 300 && res.status < 400))) {
          const old = await caches.match('./index.html');
          if (old) return old;
          return res;
        }
        const c = await caches.open(VERSION);
        c.put('./index.html', res.clone());
        return res;
      } catch (_) {
        return (await caches.match('./index.html')) || Response.error();
      }
    })());
    return;
  }

  // App code (our .js/.webmanifest): network first, so page and scripts always come from the same version.
  if (ours && /\.(js|webmanifest)$/.test(url.pathname)) {
    e.respondWith((async () => {
      const c = await caches.open(VERSION);
      try {
        const res = await fetch(req, { cache: 'no-cache' });
        if (res.ok) c.put(req, res.clone());
        return res;
      } catch (_) {
        return (await c.match(req, { ignoreSearch: true })) || Response.error();
      }
    })());
    return;
  }

  // Everything else (icons, PDF library): cache first, refresh in background.
  e.respondWith((async () => {
    const c = await caches.open(VERSION);
    const hit = await c.match(req);
    const net = fetch(req).then((res) => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => null);
    return hit || (await net) || Response.error();
  })());
});
