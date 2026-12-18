/* sw.js — the service worker.
 *
 * THE VERSION IS THE UPDATE MECHANISM (change-11). There is no "check for
 * updates" button and no "update ready" prompt: install takes over
 * immediately, activate claims the open pages and deletes every older cache,
 * so bumping VERSION and deploying is all it takes for the next launch to be
 * the new app.
 *
 * Keep VERSION in step with js/version.js. test/version.test.js fails if they
 * disagree, and also if a file the app loads is missing from PRECACHE below —
 * a missing file works online and vanishes offline, which is the worst
 * possible way to find out about it.
 */

const VERSION = '1.0.3';
const CACHE = `disciple-v${VERSION}`;

const PRECACHE = [
  './',
  'index.html',
  'manifest.json',

  'css/tokens.css',
  'css/base.css',
  'css/components.css',
  'css/day.css',
  'css/week-month.css',
  'css/editor.css',
  'css/settings-tags.css',
  'css/stats.css',
  'css/last-screens.css',
  'css/feel.css',

  'js/main.js',
  'js/store.js',
  'js/model.js',
  'js/recurrence.js',
  'js/streaks.js',
  'js/format.js',
  'js/layout.js',
  'js/select.js',
  'js/present.js',
  'js/components.js',
  'js/confirm.js',
  'js/dom.js',
  'js/icons.js',
  'js/palette.js',
  'js/version.js',
  'js/audio.js',
  'js/gestures.js',
  'js/views/screens.js',
  'js/views/editor.js',

  'icons/icon.svg',
  'icons/icon-192-v2.png',
  'icons/icon-512-v2.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      /* Do not wait for every tab to close. One user, who just deployed. */
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

/* Cache first, because every file is precached and the app has no network
 * dependencies at all — nothing it needs can be newer than the cache it was
 * installed with. A miss falls through to the network and is kept, which
 * covers a file added to the app but forgotten in PRECACHE. */
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  event.respondWith((async () => {
    const hit = await caches.match(request, { ignoreSearch: true });
    if (hit) return hit;

    try {
      const response = await fetch(request);
      if (response.ok && new URL(request.url).origin === self.location.origin) {
        const cache = await caches.open(CACHE);
        cache.put(request, response.clone());
      }
      return response;
    } catch {
      /* Offline and not in the cache. A navigation gets the shell, which is
       * the whole app; anything else is a genuine miss. */
      if (request.mode === 'navigate') {
        const shell = await caches.match('index.html');
        if (shell) return shell;
      }
      throw new Error('offline');
    }
  })());
});
