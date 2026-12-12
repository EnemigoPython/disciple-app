# Disciple — stub setup

A single page that says **Disciple**, installable on Android as a home-screen app via GitHub Pages.

## Files

```
disciple/
├── index.html
├── manifest.json
├── sw.js
└── icons/
    ├── icon-192.png
    └── icon-512.png
```

### `index.html`

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#111111">
  <title>Disciple</title>
  <link rel="manifest" href="manifest.json">
  <link rel="icon" href="icons/icon-192.png">
  <style>
    html, body { height: 100%; margin: 0; }
    body {
      display: flex; align-items: center; justify-content: center;
      background: #111; color: #eee;
      font-family: system-ui, sans-serif; font-size: 2rem;
    }
  </style>
</head>
<body>
  Disciple
  <script>
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
  </script>
</body>
</html>
```

### `manifest.json`

```json
{
  "name": "Disciple",
  "short_name": "Disciple",
  "start_url": "./",
  "scope": "./",
  "display": "standalone",
  "background_color": "#111111",
  "theme_color": "#111111",
  "icons": [
    { "src": "icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "icons/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any maskable" }
  ]
}
```

### `sw.js`

```js
const CACHE = 'disciple-v1'; // bump on every deploy
const FILES = ['./', 'index.html', 'manifest.json', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e =>
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))));

self.addEventListener('activate', e =>
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))));

self.addEventListener('fetch', e =>
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request))));
```

### Icons

Any square PNGs at 192×192 and 512×512. Placeholder with ImageMagick:

```bash
mkdir -p icons
magick -size 512x512 xc:'#111111' -fill '#eeeeee' -gravity center \
  -pointsize 300 -annotate 0 'D' icons/icon-512.png
magick icons/icon-512.png -resize 192x192 icons/icon-192.png
```

Keep the important part of the icon within the centre ~80% so Android's launcher mask doesn't crop it.

## Deploy

1. Create a **public** repo named `disciple-app` and push the files to `main`.
2. Repo **Settings → Pages → Deploy from a branch → `main` / `(root)`**.
3. Wait ~1 minute. Site is live at `https://<username>.github.io/disciple-app/`.

## Install on Android

1. Open the URL in Chrome.
2. **⋮ → Install app** (or **Add to Home screen**).

## Notes

- Use relative paths only (`manifest.json`, not `/manifest.json`) — the site lives under `/disciple/`.
- After each change, bump `CACHE` in `sw.js` (`disciple-v2`, …) or the phone keeps the old version. Updates appear on the second launch.
- Debug installability in desktop Chrome: **DevTools → Application → Manifest**.