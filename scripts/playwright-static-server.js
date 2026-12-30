const http = require('http');
const fs = require('fs');
const path = require('path');

const PROJECT = path.resolve(__dirname, '..');
const WEB = path.join(PROJECT, 'web');
const LEGACY = path.join(PROJECT, 'archive', 'pre-refonte-2026', 'site');
const legacy = process.argv.includes('--legacy');
const PORT = Number(process.env.PORT || (legacy ? 8080 : 8081));
const ROOT = legacy ? LEGACY : WEB;
const sharedPaths = [
  'games/data/',
  'games/vendor/',
  'images/flags/',
  'images/objets-caches/',
  'images/avatar/',
  'fonts/',
];

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy': [
    "default-src 'self'",
    "base-uri 'none'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://gc.zgo.at",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net",
    "font-src 'self'",
    "img-src 'self' data:",
    "media-src 'self' blob:",
    "connect-src 'self' https://api.github.com https://formspree.io https://mini-arcade.goatcounter.com",
    'form-action https://formspree.io',
    'upgrade-insecure-requests',
  ].join('; '),
};

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.apk': 'application/vnd.android.package-archive',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

function safePath(requestPath) {
  let cleanPath;
  try {
    cleanPath = decodeURIComponent(requestPath || '/');
  } catch (_error) {
    return null;
  }
  const normalized = path.normalize(cleanPath);
  const relative = normalized === path.sep ? 'index.html' : normalized.replace(/^[/\\]+/, '');
  return path.resolve(ROOT, relative);
}

function isInsideRoot(filePath) {
  const relative = path.relative(ROOT, filePath);
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));
}

function writeResponse(res, status, headers = {}) {
  res.writeHead(status, { ...SECURITY_HEADERS, ...headers });
}

const server = http.createServer((req, res) => {
  const parsed = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const absolutePath = safePath(parsed.pathname || '/');

  if (!absolutePath) {
    writeResponse(res, 400);
    res.end('Bad request');
    return;
  }

  if (!isInsideRoot(absolutePath)) {
    writeResponse(res, 403);
    res.end('Forbidden');
    return;
  }

  let filePath = absolutePath;
  if (legacy) {
    // Les deux sites utilisent les mêmes URL pour ces ressources, conservées uniquement dans web/.
    const relative = path.relative(ROOT, filePath).split(path.sep).join('/');
    if (relative === 'images/app-icon.svg' || sharedPaths.some((prefix) => relative.startsWith(prefix))) {
      filePath = path.join(WEB, relative);
    }
  }
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }

  if (!fs.existsSync(filePath)) {
    writeResponse(res, 404);
    res.end('Not found');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME[ext] || 'application/octet-stream';

  writeResponse(res, 200, { 'Content-Type': contentType });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, () => {
  console.log(`Playwright static server running at http://localhost:${PORT}`);
});
