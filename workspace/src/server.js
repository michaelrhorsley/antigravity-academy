'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { loadEnv } = require('./env');
const { ensureDb } = require('./store');

loadEnv();

const PUBLIC_DIR = path.join(__dirname, '..', 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload, null, 2);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch (err) {
        reject(new Error('Invalid JSON request body'));
      }
    });
    req.on('error', reject);
  });
}

function serveStaticFile(reqPath, res) {
  const safePath = reqPath === '/' ? '/index.html' : reqPath;
  const fullPath = path.resolve(PUBLIC_DIR, `.${safePath}`);

  // Prevent path traversal outside public/
  if (!fullPath.startsWith(PUBLIC_DIR)) {
    sendJson(res, 403, { error: 'Forbidden' });
    return;
  }

  if (!fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
    sendJson(res, 404, { error: 'Not Found' });
    return;
  }

  const ext = path.extname(fullPath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const content = fs.readFileSync(fullPath);

  res.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': content.length,
  });
  res.end(content);
}

function getAiMode() {
  if (process.env.LIFESYNC_FORCE_LOCAL === '1') {
    return 'local';
  }
  return process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0
    ? 'gemini'
    : 'local';
}

function createServer() {
  ensureDb();

  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const pathname = url.pathname;

    try {
      if (req.method === 'GET' && pathname === '/api/health') {
        sendJson(res, 200, {
          ok: true,
          app: 'LifeSync',
          aiMode: getAiMode(),
          timestamp: new Date().toISOString(),
        });
        return;
      }

      // Module 3: Add /api/items and /api/preferences routes here
      // Module 4: Add /api/schedule and /api/schedule/generate routes here
      // Module 5: Add /api/schedule/adjust and /api/summary routes here

      if (pathname.startsWith('/api/')) {
        sendJson(res, 404, { error: `API route not implemented yet: ${req.method} ${pathname}` });
        return;
      }

      if (req.method === 'GET') {
        serveStaticFile(pathname, res);
        return;
      }

      sendJson(res, 405, { error: 'Method Not Allowed' });
    } catch (err) {
      sendJson(res, 400, { error: err.message || 'Bad Request' });
    }
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  const server = createServer();
  server.listen(port, '127.0.0.1', () => {
    console.log(`LifeSync running at http://localhost:${port} (AI mode: ${getAiMode()})`);
  });
}

module.exports = { createServer, sendJson, readJsonBody, getAiMode };
