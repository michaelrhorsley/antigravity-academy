'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { getPublicCurriculum, gradeQuiz } = require('./lib/curriculum');
const {
  DEFAULT_PROGRESS_PATH,
  readProgress,
  setStepCompleted,
  saveQuizResult,
  saveVerificationResult,
  resetProgress,
} = require('./lib/progress');
const { DEFAULT_WORKSPACE_DIR, verifyModule, getWorkspaceStatus } = require('./lib/validators');

const PUBLIC_DIR = path.join(__dirname, 'public');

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
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function serveStatic(reqPath, res) {
  const safePath = reqPath === '/' ? '/index.html' : reqPath;
  const fullPath = path.resolve(PUBLIC_DIR, `.${safePath}`);

  if (!fullPath.startsWith(PUBLIC_DIR)) {
    sendJson(res, 403, { error: 'Forbidden' });
    return;
  }
  if (!fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
    sendJson(res, 404, { error: 'Not Found' });
    return;
  }

  const ext = path.extname(fullPath).toLowerCase();
  const content = fs.readFileSync(fullPath);
  res.writeHead(200, {
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    'Content-Length': content.length,
  });
  res.end(content);
}

function createPortalServer(options = {}) {
  const workspaceDir = options.workspaceDir || DEFAULT_WORKSPACE_DIR;
  const progressPath = options.progressPath || DEFAULT_PROGRESS_PATH;

  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const pathname = url.pathname;

    try {
      if (req.method === 'GET' && pathname === '/api/curriculum') {
        sendJson(res, 200, getPublicCurriculum());
        return;
      }

      if (req.method === 'GET' && pathname === '/api/progress') {
        sendJson(res, 200, readProgress(progressPath));
        return;
      }

      if (req.method === 'POST' && pathname === '/api/progress/step') {
        const body = await readJsonBody(req);
        if (!body.stepId || typeof body.stepId !== 'string') {
          sendJson(res, 400, { error: 'stepId is required' });
          return;
        }
        const updated = setStepCompleted(body.stepId, Boolean(body.completed), progressPath);
        sendJson(res, 200, updated);
        return;
      }

      if (req.method === 'POST' && pathname === '/api/progress/reset') {
        const updated = resetProgress(progressPath);
        sendJson(res, 200, updated);
        return;
      }

      const quizMatch = pathname.match(/^\/api\/quiz\/([a-z0-9-]+)$/);
      if (req.method === 'POST' && quizMatch) {
        const moduleId = quizMatch[1];
        const body = await readJsonBody(req);
        const graded = gradeQuiz(moduleId, body.answers || {});
        if (!graded) {
          sendJson(res, 404, { error: `Unknown module: ${moduleId}` });
          return;
        }
        saveQuizResult(moduleId, graded, progressPath);
        sendJson(res, 200, graded);
        return;
      }

      const verifyMatch = pathname.match(/^\/api\/verify\/([a-z0-9-]+)$/);
      if (req.method === 'POST' && verifyMatch) {
        const moduleId = verifyMatch[1];
        const result = await verifyModule(moduleId, workspaceDir);
        if (!result) {
          sendJson(res, 404, { error: `Unknown module: ${moduleId}` });
          return;
        }
        saveVerificationResult(moduleId, result, progressPath);
        sendJson(res, 200, result);
        return;
      }

      if (req.method === 'GET' && pathname === '/api/workspace/status') {
        const status = await getWorkspaceStatus(workspaceDir);
        sendJson(res, 200, status);
        return;
      }

      if (pathname.startsWith('/api/')) {
        sendJson(res, 404, { error: `Unknown API route: ${req.method} ${pathname}` });
        return;
      }

      if (req.method === 'GET') {
        serveStatic(pathname, res);
        return;
      }

      sendJson(res, 405, { error: 'Method Not Allowed' });
    } catch (err) {
      sendJson(res, 500, { error: err.message || 'Internal Server Error' });
    }
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 4321;
  const server = createPortalServer();
  server.listen(port, '127.0.0.1', () => {
    console.log(`\nAntigravity Academy Course Portal running at http://localhost:${port}`);
    console.log(`Workspace being verified: ${DEFAULT_WORKSPACE_DIR}\n`);
  });
}

module.exports = { createPortalServer };
