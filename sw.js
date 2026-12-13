const CACHE = 'disciple-v2'; // bump on every deploy

// Everything the app loads. The module graph is explicit rather than
// discovered, so a file added to the app and forgotten here simply will not
// be available offline — worth checking when the file list changes.
const FILES = [
  './',
  'index.html',
  'app.js',
  'manifest.json',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'proto/data.js',
  'proto/shared/base.css',
  'proto/shared/components.css',
  'proto/shared/day.css',
  'proto/shared/week-month.css',
  'proto/shared/editor.css',
  'proto/shared/settings-tags.css',
  'proto/shared/feel.css',
  'proto/shared/last-screens.css',
  'proto/shared/components.js',
  'proto/shared/screens.js',
  'proto/shared/editor.js',
  'proto/shared/swipe.js',
  'proto/shared/audio.js',
];

self.addEventListener('install', e =>
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))));

self.addEventListener('activate', e =>
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))));

self.addEventListener('fetch', e =>
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request))));
