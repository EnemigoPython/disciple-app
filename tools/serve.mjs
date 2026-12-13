/* Dev server. `node tools/serve.mjs` from the repo root.
 *
 * .mjs rather than .js so it stays a module regardless of what package.json
 * says, and so `node --test` never picks it up.
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.argv[2] ?? 4173);
const ROOT = path.resolve(import.meta.dirname, '..');

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};

/* Dev-only: let a page write a generated file straight to disk, so things
 * like rasterised icons do not have to be carried back as data URLs.
 * Confined to design/ under the repo, and this server never runs anywhere
 * but a local machine. */
function save(req, res, target) {
  const dest = path.resolve(ROOT, target);
  if (!dest.startsWith(path.join(ROOT, 'design'))) { res.writeHead(403).end('design/ only'); return; }
  const chunks = [];
  req.on('data', (c) => chunks.push(c));
  req.on('end', () => {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, Buffer.concat(chunks));
    res.writeHead(200, { 'Content-Type': 'text/plain' }).end('saved ' + target);
  });
}

http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (req.method === 'POST' && url === '/__save') {
    const target = new URL(req.url, 'http://x').searchParams.get('path');
    return save(req, res, target ?? '');
  }
  let file = path.join(ROOT, url === '/' ? 'index.html' : url);
  if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
    file = path.join(file, 'index.html');
  }
  if (!fs.existsSync(file)) { res.writeHead(404).end('not found'); return; }

  res.writeHead(200, {
    'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream',
    /* No caching in development, or a stylesheet edit takes a hard reload to
     * show up and you spend ten minutes debugging CSS that is already fixed. */
    'Cache-Control': 'no-store',
  });
  fs.createReadStream(file).pipe(res);
}).listen(PORT, () => console.log(`http://localhost:${PORT}`));
