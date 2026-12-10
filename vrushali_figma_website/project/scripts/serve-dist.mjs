/**
 * Production static server for the Rayen Media website.
 *
 * Serves the generated `dist` folder, including the per-route prerendered files
 * (`/about/index.html`, `/services/.../index.html`, ...), fonts, images, the
 * sitemap and the client bundle. Unknown paths get `404.html`.
 *
 * Usage:
 *   npm run build
 *   npm run serve
 *
 * Set PORT and HOST when hosting on another machine/network:
 *   $env:PORT=5173; $env:HOST=0.0.0.0; npm run serve
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const port = Number(process.env.PORT || 5173);
const host = process.env.HOST || '0.0.0.0';

if (!fs.existsSync(root)) {
  console.error('dist/ was not found. Run "npm run build" first.');
  process.exit(1);
}

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

function sendFile(res, filePath, status = 200) {
  const body = fs.readFileSync(filePath);
  res.writeHead(status, {
    'Content-Type': types[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
    'Cache-Control': /[\\/]assets[\\/]/.test(filePath) ? 'public, max-age=31536000, immutable' : 'no-cache',
  });
  res.end(body);
}

const server = http.createServer((req, res) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, `http://${host}`).pathname);
  } catch {
    res.writeHead(400).end('Bad request');
    return;
  }

  const relative = pathname.replace(/^\/+/, '');
  const candidates = relative
    ? [path.join(root, relative), path.join(root, relative, 'index.html'), path.join(root, `${relative}.html`)]
    : [path.join(root, 'index.html')];

  for (const candidate of candidates) {
    const resolved = path.resolve(candidate);
    if (!resolved.startsWith(path.resolve(root) + path.sep) && resolved !== path.resolve(root)) continue;
    if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
      sendFile(res, resolved);
      return;
    }
  }

  const notFound = path.join(root, '404.html');
  if (fs.existsSync(notFound)) sendFile(res, notFound, 404);
  else {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Page not found');
  }
});

server.listen(port, host, () => {
  const address = host === '0.0.0.0' ? `http://localhost:${port}` : `http://${host}:${port}`;
  console.log(`Rayen Media website serving ${root}`);
  console.log(`Local:   ${address}`);
  if (host === '0.0.0.0') {
    console.log('Network: open the LAN IP of this computer on port ' + port);
  }
  console.log(`CRM login link resolves from the website host on port 3000 (unless VITE_CRM_URL is set at build time).`);
});
