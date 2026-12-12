// Dev server for the prototypes. `node proto/serve.js` from the repo root.
// Prototype-only convenience; goes away with proto/.

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const PORT = 4173;
const ROOT = path.resolve(__dirname, '..');

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};

http
  .createServer((req, res) => {
    let urlPath = decodeURIComponent(req.url.split('?')[0].split('#')[0]);
    if (urlPath.endsWith('/')) urlPath += 'index.html';

    const file = path.join(ROOT, urlPath);
    // Refuse anything that escapes the repo root.
    if (!file.startsWith(ROOT)) {
      res.writeHead(403);
      return res.end('forbidden');
    }

    fs.readFile(file, (err, data) => {
      if (err) {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        return res.end('404 ' + urlPath);
      }
      res.writeHead(200, {
        'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream',
        'Cache-Control': 'no-store', // always serve the latest edit
      });
      res.end(data);
    });
  })
  .listen(PORT, '0.0.0.0', () => {
    const nets = os.networkInterfaces();
    const lan = Object.values(nets)
      .flat()
      .filter((n) => n && n.family === 'IPv4' && !n.internal)
      .map((n) => n.address);

    console.log(`\n  Disciple prototypes\n`);
    console.log(`  this machine   http://localhost:${PORT}/proto/`);
    lan.forEach((ip) => console.log(`  phone          http://${ip}:${PORT}/proto/`));
    console.log(`\n  Ctrl+C to stop\n`);
  });
