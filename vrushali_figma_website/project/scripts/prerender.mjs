/**
 * Build-time route shells: per-page title/description/canonical/Open Graph,
 * static HTML files for each known route, sitemap.xml and robots.txt.
 *
 * Usage (after `vite build`):
 *   node scripts/prerender.mjs [outDir]
 *
 * Set VITE_SITE_URL in .env (or the environment) to the public/LAN origin,
 * e.g. VITE_SITE_URL=http://192.168.0.216:5173. Without it the script uses
 * http://localhost:5173 and prints a warning.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const routes = JSON.parse(fs.readFileSync(path.join(root, 'src', 'seo', 'routes.json'), 'utf8'));
const outDir = path.resolve(root, process.argv[2] || process.env.BUILD_OUT_DIR || 'dist');

function readEnv(name) {
  if (process.env[name]) return process.env[name];
  const envPath = path.join(root, '.env');
  if (!fs.existsSync(envPath)) return '';
  const line = fs.readFileSync(envPath, 'utf8').split(/\r?\n/).find((entry) => entry.startsWith(`${name}=`));
  if (!line) return '';
  return line.slice(name.length + 1).trim().replace(/^['"]|['"]$/g, '');
}

const siteUrl = (readEnv('VITE_SITE_URL') || 'http://localhost:5173').replace(/\/+$/, '');
if (!/^https?:\/\/[^/]+/i.test(siteUrl)) {
  throw new Error(`VITE_SITE_URL must be an absolute http(s) URL, received: ${siteUrl}`);
}
if (/^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(siteUrl)) {
  console.warn(`! VITE_SITE_URL is ${siteUrl}. Set it to the LAN/public origin before deploying for correct canonical and social URLs.`);
}

const templatePath = path.join(outDir, 'index.html');
if (!fs.existsSync(templatePath)) {
  throw new Error(`Built index.html not found at ${templatePath}. Run "vite build" first.`);
}
let template = fs.readFileSync(templatePath, 'utf8');
// Make repeated prerender runs idempotent: strip any previously injected app root
// markup back to the empty mount node before injecting fresh SSR HTML.
template = template.replace(/<div id="root">[\s\S]*<\/div>\s*<\/body>/, '<div id="root"></div></body>');

// The optional SSR bundle gives real page HTML (not just metadata). When it is
// absent, the script still writes route-specific metadata plus a <noscript>
// fallback, so social/search metadata never depends on JavaScript.
const serverBundle = path.join(root, '.prerender', 'entry-server.js');
let renderRoute = null;
if (fs.existsSync(serverBundle)) {
  const serverModule = await import(pathToFileURL(serverBundle).href);
  renderRoute = serverModule.render;
} else {
  console.warn('! SSR bundle not found; writing metadata-only route shells. Run "npm run build" for full prerender.');
}

const escapeHtml = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

const escapeXml = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');

function headFor(route) {
  const url = `${siteUrl}${route.path === '/' ? '/' : route.path}`;
  const image = `${siteUrl}/og-rayen.jpg`;
  const title = escapeHtml(route.title);
  const description = escapeHtml(route.description);
  return [
    `<title>${title}</title>`,
    `<meta name="description" content="${description}" />`,
    '<meta name="robots" content="index, follow" />',
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="${route.type}" />`,
    '<meta property="og:site_name" content="Rayen Media" />',
    '<meta property="og:locale" content="en_IN" />',
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${image}" />`,
    '<meta property="og:image:type" content="image/jpeg" />',
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    '<meta property="og:image:alt" content="Rayen Media — Bold ideas. Powerful brands." />',
    '<meta name="twitter:card" content="summary_large_image" />',
    `<meta name="twitter:title" content="${title}" />`,
    `<meta name="twitter:description" content="${description}" />`,
    `<meta name="twitter:image" content="${image}" />`,
  ].join('\n    ');
}

function fallbackFor(route) {
  const title = escapeHtml(route.title);
  const description = escapeHtml(route.description);
  return `<noscript><div style="padding:48px 24px;max-width:760px;margin:0 auto;font-family:system-ui,sans-serif;color:#171735;line-height:1.6"><h1 style="font-size:2rem;line-height:1.15">${title}</h1><p>${description}</p><p><a href="/">Home</a> · <a href="/services">Services</a> · <a href="/contact">Contact</a></p></div></noscript>`;
}

function pageFor(route, appMarkup = '') {
  let html = template
    .replace(/\s*<title>[\s\S]*?<\/title>/i, '')
    .replace(/\s*<meta\s+(?:name|property)="(?:description|robots|og:[^"]+|twitter:[^"]+)"[^>]*>/gi, '')
    .replace(/\s*<link\s+rel="canonical"[^>]*>/gi, '');
  html = html.replace('</head>', `    ${headFor(route)}\n  </head>`);
  html = html.replace('<div id="root"></div>', `<div id="root">${appMarkup || fallbackFor(route)}</div>`);
  return html;
}

async function writeRoute(route) {
  const appMarkup = renderRoute ? await renderRoute(route.path) : '';
  const html = pageFor(route, appMarkup);
  if (route.path === '/') {
    fs.writeFileSync(path.join(outDir, 'index.html'), html);
    return;
  }
  const routeDir = path.join(outDir, route.path.replace(/^\/+/, ''));
  fs.mkdirSync(routeDir, { recursive: true });
  fs.writeFileSync(path.join(routeDir, 'index.html'), html);
}

for (const route of routes) await writeRoute(route);

// A useful 404 for static hosting; the SPA also handles unknown client routes.
const notFound = {
  path: '/404',
  title: 'Page Not Found | Rayen Media',
  description: 'That page could not be found. Return to Rayen Media or contact the team.',
  type: 'website',
};
const notFoundMarkup = renderRoute ? await renderRoute('/404') : '';
let notFoundHtml = pageFor(notFound, notFoundMarkup)
  .replace('<meta name="robots" content="index, follow" />', '<meta name="robots" content="noindex, follow" />')
  .replace(/\s*<link rel="canonical"[^>]*>/gi, '');
fs.writeFileSync(path.join(outDir, '404.html'), notFoundHtml);

const priorityFor = (route) => {
  if (route.path === '/') return '1.0';
  if (['/about', '/services', '/work', '/blog', '/contact'].includes(route.path)) return '0.8';
  if (route.path.startsWith('/services/')) return '0.7';
  if (route.path.startsWith('/blog/')) return '0.6';
  return '0.3';
};
const changefreqFor = (route) => (route.path === '/' || route.path === '/blog' ? 'weekly' : 'monthly');

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes
  .map(
    (route) =>
      `  <url>\n    <loc>${escapeXml(`${siteUrl}${route.path === '/' ? '/' : route.path}`)}</loc>\n    <changefreq>${changefreqFor(route)}</changefreq>\n    <priority>${priorityFor(route)}</priority>\n  </url>`,
  )
  .join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(outDir, 'sitemap.xml'), sitemap);

fs.writeFileSync(
  path.join(outDir, 'robots.txt'),
  `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`,
);

console.log(`✓ Route shells written (${routes.length} routes + 404.html)`);
console.log(`✓ sitemap.xml and robots.txt written for ${siteUrl}`);
process.exit(0);
