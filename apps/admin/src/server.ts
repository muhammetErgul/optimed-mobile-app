import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, resolve } from 'node:path';

const DEFAULT_PORT = 3001;
const PUBLIC_DIR = resolve(__dirname, '..', 'public');

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
};

const SECURITY_HEADERS: Record<string, string> = {
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy':
    "default-src 'self'; connect-src 'self' http://localhost:3000 https:; style-src 'self'; script-src 'self'; img-src 'self' data: https:",
};

const server = createServer(async (req, res) => {
  const reqPath = (req.url ?? '/').split('?')[0] ?? '/';
  if (reqPath === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json', ...SECURITY_HEADERS });
    res.end(JSON.stringify({ status: 'ok', service: 'optimed-admin' }));
    return;
  }

  const relativePath = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
  const fullPath = resolve(join(PUBLIC_DIR, relativePath));
  if (!fullPath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403, SECURITY_HEADERS);
    res.end('Forbidden');
    return;
  }

  try {
    const content = await readFile(fullPath);
    const contentType = MIME_TYPES[extname(fullPath)] ?? 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': contentType, ...SECURITY_HEADERS });
    res.end(content);
  } catch {
    res.writeHead(404, SECURITY_HEADERS);
    res.end('Not found');
  }
});

const port = Number(process.env.ADMIN_PORT ?? DEFAULT_PORT);
server.listen(port, '0.0.0.0', () => {
  console.log(`Optimed Admin & Kurum Portalı running on http://localhost:${port}`);
});
