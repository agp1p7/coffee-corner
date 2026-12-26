const CACHE_NAME = 'yiyu-coffee-shell-v101';
const PRECACHE_URLS = [
  './',
  './index.html',
  './privacy.html',
  './terms.html',
  './manifest.webmanifest?v=corner-4',
  './coffee-header.css?v=1',
  './coffee-visual-ui.css?v=21',
  './coffee-storage.js?v=2',
  './champions-data.json?v=1',
  './coffee-step-model.js?v=1',
  './coffee-grinder-guide.js?v=6',
  './recipe-draft-fix.js?v=8',
  './coffee-i18n.js?v=5',
  './coffee-equipment.js?v=21',
  './coffee-brew-flow.js?v=30',
  './coffee-bean-scanner.js?v=5',
  './coffee-flavor-wheel.js?v=2',
  './coffee-insights.js?v=2',
  './coffee-passport.js?v=1',
  './coffee-wrapped.js?v=1',
  './coffee-workspace.js?v=57',
  './coffee-diagnostic.js?v=8',
  './coffee-monthly-report.js?v=11',
  './coffee-cafe-log.js?v=5',
  './coffee-coldbrew.js?v=2',
  './coffee-tasting-ui.js?v=13',
  './coffee-champion-recipes.js?v=34',
  './coffee-lazy-loader.js?v=1',
  './coffee-visual-ui.js?v=85',
  './coffee-select-ui.js?v=2',
  './coffee-brew-school.js?v=7',
  './assets/brew-school/po-1.webp?v=1',
  './assets/brew-school/po-2.webp?v=1',
  './assets/brew-school/po-3.webp?v=1',
  './assets/brew-school/po-4.webp?v=1',
  './assets/brew-school/po-5.webp?v=1',
  './assets/brew-school/ap-1.webp?v=2',
  './assets/brew-school/ap-2.webp?v=2',
  './assets/brew-school/ap-3.webp?v=2',
  './assets/brew-school/ap-4.webp?v=1',
  './assets/brew-school/ap-5.webp?v=1',
  './coffee-onboarding.js?v=7',
  './coffee-whats-new.js?v=14',
  './coffee-pwa.js?v=12',
  './coffee-cloud-sync.js?v=15',
  './coffee-qr.js?v=1',
  './coffee-recipe-share.js?v=8',
  './coffee-share-card-renderer.js?v=layout-c-12theme-1',
  './coffee-icon-180.png?v=corner-1',
  './coffee-icon-192.png?v=corner-1',
  './coffee-icon-512.png?v=corner-1',
  './coffee-icon-192.svg?v=corner-1',
  './assets/og-cover.png?v=1',
  './assets/empty-states/beans.webp?v=2',
  './assets/empty-states/journal.webp?v=2',
  './assets/empty-states/report.webp?v=2'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => Promise.allSettled(PRECACHE_URLS.map(u => cache.add(u))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(k => k.startsWith('yiyu-coffee-shell-') && k !== CACHE_NAME)
          .map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch (e) {
    return;
  }
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req)
      .then(res => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(async () => {
        const cache = await caches.open(CACHE_NAME);
        const exact = await cache.match(req, { ignoreSearch: false });
        if (exact) return exact;
        const loose = await cache.match(req, { ignoreSearch: true });
        if (loose) return loose;
        if (req.mode === 'navigate') {
          const fallback = await cache.match('./index.html') || await cache.match('./');
          if (fallback) return fallback;
        }
        return Response.error();
      })
  );
});
