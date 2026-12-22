'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const {
  MODULES,
  getTotalDurationMinutes,
  getPublicCurriculum,
  gradeQuiz,
} = require('../portal/lib/curriculum');
const { verifyModule, DEFAULT_WORKSPACE_DIR } = require('../portal/lib/validators');
const { createPortalServer } = require('../portal/server');

const LEARNER_ARTIFACTS = new Set([
  '.git',
  '.agents',
  'mcp',
  '.env',
  'db.json',
  'GEMINI.md',
  'AGENTS.md',
  'gemini.js',
]);

function copyDirSync(src, dest, exclude = new Set()) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (exclude.has(entry.name)) continue;
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirSync(srcPath, destPath, exclude);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

const STARTER_HEALTH_TEST = `'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('../src/server');
test('GET /api/health returns LifeSync health status', async () => {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const res = await fetch('http://127.0.0.1:' + server.address().port + '/api/health');
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.equal(body.app, 'LifeSync');
  } finally {
    server.close();
  }
});
`;

/**
 * Builds an isolated clean starter workspace fixture so tests always stay
 * independent of a learner's live progress inside workspace/.
 */
function buildStarterWorkspaceFixture() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-starter-fixture-'));
  copyDirSync(DEFAULT_WORKSPACE_DIR, dir, LEARNER_ARTIFACTS);
  fs.writeFileSync(
    path.join(dir, 'src', 'server.js'),
    `'use strict';
const http = require('node:http');
const { loadEnv } = require('./env');
const { ensureDb } = require('./store');
loadEnv();
function createServer() {
  ensureDb();
  return http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    if (req.method === 'GET' && url.pathname === '/api/health') {
      const body = JSON.stringify({ ok: true, app: 'LifeSync', aiMode: 'local' });
      res.writeHead(200, { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) });
      return res.end(body);
    }
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Not implemented' }));
  });
}
if (require.main === module) {
  createServer().listen(Number(process.env.PORT) || 3000, '127.0.0.1');
}
module.exports = { createServer };
`,
    'utf8'
  );
  fs.writeFileSync(path.join(dir, 'test', 'app.test.js'), STARTER_HEALTH_TEST, 'utf8');
  return dir;
}

/**
 * Builds an isolated temporary fixture simulating a learner who has completed
 * all 8 modules of Antigravity Academy (LifeSync + all Antigravity customizations).
 */
function buildCompletedWorkspaceFixture() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-completed-fixture-'));
  copyDirSync(DEFAULT_WORKSPACE_DIR, dir, LEARNER_ARTIFACTS);
  fs.writeFileSync(path.join(dir, 'test', 'app.test.js'), STARTER_HEALTH_TEST, 'utf8');

  const git = (args) =>
    execFileSync('git', args, {
      cwd: dir,
      encoding: 'utf8',
      env: {
        ...process.env,
        GIT_AUTHOR_NAME: 'Academy Test',
        GIT_AUTHOR_EMAIL: 'test@example.com',
        GIT_COMMITTER_NAME: 'Academy Test',
        GIT_COMMITTER_EMAIL: 'test@example.com',
      },
    });

  // Module 2: Git init, baseline commit, feature branch
  git(['init', '-b', 'main']);
  git(['add', '.']);
  git(['commit', '-m', 'chore: initial starter workspace']);
  git(['switch', '-c', 'feat/lifesync-complete']);

  // Module 4: GEMINI.md rules + src/gemini.js (Gemini REST + local fallback + adjuster)
  fs.writeFileSync(
    path.join(dir, 'GEMINI.md'),
    `# LifeSync Workspace Rules\n\n- Use Node.js 22 standard libraries and vanilla HTML/CSS/JS only (zero external npm packages).\n- Never hardcode or log GEMINI_API_KEY; always read from process.env.\n- Keep LIFESYNC_DB_PATH and LIFESYNC_FORCE_LOCAL=1 working for deterministic offline tests.\n- Always add unit tests in test/app.test.js and run npm test after changes.\n`,
    'utf8'
  );

  fs.writeFileSync(
    path.join(dir, 'src', 'gemini.js'),
    `'use strict';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function toMins(t) {
  const [h, m] = String(t || '07:00').split(':').map(Number);
  return h * 60 + (m || 0);
}

function toHHMM(mins) {
  const h = String(Math.floor(mins / 60)).padStart(2, '0');
  const m = String(mins % 60).padStart(2, '0');
  return h + ':' + m;
}

function generateLocalSchedule(db) {
  const wake = toMins(db.preferences?.wakeTime || '07:00');
  const sleep = toMins(db.preferences?.sleepTime || '23:00');
  const blocks = [];
  const busyByDay = new Map(DAYS.map((d) => [d, []]));

  for (const item of db.items || []) {
    if (item.kind === 'fixed' && item.day && item.startTime && item.endTime) {
      const s = toMins(item.startTime);
      const e = toMins(item.endTime);
      busyByDay.get(item.day)?.push([s, e]);
      blocks.push({
        id: 'blk-' + item.id,
        title: item.title,
        day: item.day,
        startTime: item.startTime,
        endTime: item.endTime,
        category: item.category || 'general',
        kind: 'fixed',
        reason: 'Fixed commitment',
      });
    }
  }

  let counter = 1;
  for (const item of db.items || []) {
    if (item.kind !== 'flexible') continue;
    const duration = Number(item.durationMinutes) || 60;
    const sessions = Number(item.sessionsPerWeek) || 1;
    let placed = 0;

    for (const day of DAYS) {
      if (placed >= sessions) break;
      const busy = (busyByDay.get(day) || []).slice().sort((a, b) => a[0] - b[0]);
      const preferredStart =
        item.preferredPeriod === 'evening'
          ? Math.max(wake, 17 * 60)
          : item.preferredPeriod === 'afternoon'
            ? Math.max(wake, 12 * 60)
            : wake;

      for (let cursor = preferredStart; cursor + duration <= sleep; cursor += 30) {
        const end = cursor + duration;
        const collides = busy.some(([bs, be]) => cursor < be && end > bs);
        if (!collides) {
          busyByDay.get(day).push([cursor, end]);
          blocks.push({
            id: 'blk-flex-' + counter++,
            title: item.title,
            day,
            startTime: toHHMM(cursor),
            endTime: toHHMM(end),
            category: item.category || 'general',
            kind: 'flexible',
            reason: 'Scheduled in preferred ' + (item.preferredPeriod || 'open') + ' window',
          });
          placed++;
          break;
        }
      }
    }
  }

  return {
    generatedAt: new Date().toISOString(),
    provider: 'local',
    summary: 'Generated ' + blocks.length + ' conflict-free blocks using the local fallback scheduler.',
    blocks,
  };
}

async function generateSchedule(db) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey && process.env.LIFESYNC_FORCE_LOCAL !== '1') {
    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent?key=' + encodeURIComponent(apiKey);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: 'Create a JSON schedule for: ' + JSON.stringify(db) }] }],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed.blocks) && parsed.blocks.length > 0) {
          return {
            generatedAt: new Date().toISOString(),
            provider: 'gemini',
            summary: parsed.summary || 'Generated with Gemini API.',
            blocks: parsed.blocks,
          };
        }
      }
    } catch {
      // Fall through to local fallback
    }
  }
  return generateLocalSchedule(db);
}

async function adjustSchedule(db, instruction) {
  const current = db.schedule?.blocks?.length ? db.schedule : generateLocalSchedule(db);
  const blocks = current.blocks.map((b) => ({ ...b }));
  const lower = String(instruction || '').toLowerCase();
  const targetDay = DAYS.find((d) => lower.includes(d.toLowerCase())) || 'Thu';
  const flexBlock = blocks.find((b) => b.kind === 'flexible' && lower.includes(b.title.toLowerCase().split(' ')[0]));
  if (flexBlock) {
    const dur = toMins(flexBlock.endTime) - toMins(flexBlock.startTime);
    const busy = blocks
      .filter((b) => b.id !== flexBlock.id && b.day === targetDay)
      .map((b) => [toMins(b.startTime), toMins(b.endTime)]);
    for (let c = 17 * 60; c + dur <= 22 * 60; c += 30) {
      if (!busy.some(([s, e]) => c < e && c + dur > s)) {
        flexBlock.day = targetDay;
        flexBlock.startTime = toHHMM(c);
        flexBlock.endTime = toHHMM(c + dur);
        flexBlock.reason = 'Adjusted per instruction: ' + instruction;
        break;
      }
    }
  }
  return {
    ...current,
    generatedAt: new Date().toISOString(),
    summary: 'Adjusted schedule: ' + instruction,
    lastAdjustment: instruction,
    blocks,
  };
}

module.exports = { generateSchedule, generateLocalSchedule, adjustSchedule };
`,
    'utf8'
  );

  // Modules 3, 4, 5: Completed src/server.js
  fs.writeFileSync(
    path.join(dir, 'src', 'server.js'),
    `'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { loadEnv } = require('./env');
const { ensureDb, readDb, writeDb } = require('./store');
const { generateSchedule, adjustSchedule } = require('./gemini');

loadEnv();

const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'application/javascript' };

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(body) });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      resolve(raw ? JSON.parse(raw) : {});
    });
    req.on('error', reject);
  });
}

function getAiMode() {
  if (process.env.LIFESYNC_FORCE_LOCAL === '1') return 'local';
  return process.env.GEMINI_API_KEY ? 'gemini' : 'local';
}

function toMins(t) {
  const [h, m] = String(t || '00:00').split(':').map(Number);
  return h * 60 + (m || 0);
}

function createServer() {
  ensureDb();
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const p = url.pathname;
    try {
      if (req.method === 'GET' && p === '/api/health') {
        return sendJson(res, 200, { ok: true, app: 'LifeSync', aiMode: getAiMode() });
      }
      if (req.method === 'GET' && p === '/api/items') {
        return sendJson(res, 200, { items: readDb().items });
      }
      if (req.method === 'POST' && p === '/api/items') {
        const body = await readJsonBody(req);
        const db = readDb();
        const item = { id: 'item-' + Date.now() + '-' + Math.random().toString(16).slice(2, 6), ...body };
        db.items.push(item);
        writeDb(db);
        return sendJson(res, 201, { item });
      }
      const itemMatch = p.match(/^\\/api\\/items\\/([^/]+)$/);
      if (itemMatch && req.method === 'PATCH') {
        const id = decodeURIComponent(itemMatch[1]);
        const body = await readJsonBody(req);
        const db = readDb();
        const idx = db.items.findIndex((i) => i.id === id);
        if (idx === -1) return sendJson(res, 404, { error: 'Not found' });
        db.items[idx] = { ...db.items[idx], ...body, id };
        writeDb(db);
        return sendJson(res, 200, { item: db.items[idx] });
      }
      if (itemMatch && req.method === 'DELETE') {
        const id = decodeURIComponent(itemMatch[1]);
        const db = readDb();
        const before = db.items.length;
        db.items = db.items.filter((i) => i.id !== id);
        if (db.items.length === before) return sendJson(res, 404, { error: 'Not found' });
        writeDb(db);
        return sendJson(res, 200, { deleted: true });
      }
      if (req.method === 'GET' && p === '/api/preferences') {
        return sendJson(res, 200, { preferences: readDb().preferences });
      }
      if (req.method === 'PUT' && p === '/api/preferences') {
        const body = await readJsonBody(req);
        const db = readDb();
        db.preferences = { ...db.preferences, ...body };
        writeDb(db);
        return sendJson(res, 200, { preferences: db.preferences });
      }
      if (req.method === 'GET' && p === '/api/schedule') {
        return sendJson(res, 200, { schedule: readDb().schedule });
      }
      if (req.method === 'POST' && p === '/api/schedule/generate') {
        const db = readDb();
        db.schedule = await generateSchedule(db);
        writeDb(db);
        return sendJson(res, 200, { schedule: db.schedule });
      }
      if (req.method === 'POST' && p === '/api/schedule/adjust') {
        const body = await readJsonBody(req);
        const db = readDb();
        db.schedule = await adjustSchedule(db, body.instruction || '');
        writeDb(db);
        return sendJson(res, 200, { schedule: db.schedule });
      }
      if (req.method === 'GET' && p === '/api/summary') {
        const db = readDb();
        const blocks = db.schedule?.blocks || [];
        let totalScheduledMinutes = 0;
        const byCategory = {};
        const byDay = {};
        for (const b of blocks) {
          const dur = Math.max(0, toMins(b.endTime) - toMins(b.startTime));
          totalScheduledMinutes += dur;
          byCategory[b.category || 'general'] = (byCategory[b.category || 'general'] || 0) + dur;
          byDay[b.day] = (byDay[b.day] || 0) + dur;
        }
        const awakePerWeek = Math.max(0, toMins(db.preferences?.sleepTime || '23:00') - toMins(db.preferences?.wakeTime || '07:00')) * 7;
        return sendJson(res, 200, {
          totalScheduledMinutes,
          totalFreeMinutes: Math.max(0, awakePerWeek - totalScheduledMinutes),
          byCategory,
          byDay,
        });
      }
      if (req.method === 'GET') {
        const filePath = path.resolve(PUBLIC_DIR, '.' + (p === '/' ? '/index.html' : p));
        if (filePath.startsWith(PUBLIC_DIR) && fs.existsSync(filePath)) {
          res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
          return res.end(fs.readFileSync(filePath));
        }
      }
      sendJson(res, 404, { error: 'Not Found' });
    } catch (err) {
      sendJson(res, 400, { error: err.message });
    }
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  createServer().listen(port, '127.0.0.1', () => console.log('LifeSync on ' + port));
}

module.exports = { createServer };
`,
    'utf8'
  );

  // Module 5: Skill + helper script
  const skillDir = path.join(dir, '.agents', 'skills', 'lifesync-feature');
  fs.mkdirSync(path.join(skillDir, 'scripts'), { recursive: true });
  fs.writeFileSync(
    path.join(skillDir, 'SKILL.md'),
    `---\nname: lifesync-feature\ndescription: >-\n  Use this skill whenever adding a new API endpoint, scheduling capability,\n  or UI widget to the LifeSync application.\n---\n\n# LifeSync Feature Workflow\n\n1. Confirm API & JSON store contract.\n2. Implement with zero external dependencies.\n3. Update unit tests and run [verify-app.sh](./scripts/verify-app.sh).\n`,
    'utf8'
  );
  const verifySh = path.join(skillDir, 'scripts', 'verify-app.sh');
  fs.writeFileSync(verifySh, '#!/usr/bin/env bash\nset -euo pipefail\nnode --check src/server.js\nnpm test\n', { mode: 0o755 });

  // Module 6: Local Stdio MCP server
  fs.mkdirSync(path.join(dir, 'mcp'), { recursive: true });
  const mcpFile = path.join(dir, 'mcp', 'lifesync-mcp.js');
  fs.writeFileSync(
    mcpFile,
    `#!/usr/bin/env node
'use strict';
const readline = require('node:readline');
const { readDb, writeDb } = require('../src/store');
const { generateSchedule } = require('../src/gemini');

const TOOLS = [
  { name: 'get_schedule_overview', description: 'Return current LifeSync items, preferences, and schedule.', inputSchema: { type: 'object', properties: {} } },
  { name: 'add_life_item', description: 'Add a fixed or flexible life item to LifeSync.', inputSchema: { type: 'object', properties: { title: { type: 'string' }, kind: { type: 'string' } }, required: ['title', 'kind'] } },
  { name: 'generate_schedule', description: 'Generate and persist a conflict-free weekly schedule.', inputSchema: { type: 'object', properties: {} } },
];

function send(obj) {
  process.stdout.write(JSON.stringify(obj) + '\\n');
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', async (line) => {
  if (!line.trim()) return;
  const msg = JSON.parse(line);
  if (msg.method === 'notifications/initialized') return;
  if (msg.method === 'initialize') {
    return send({ jsonrpc: '2.0', id: msg.id, result: { protocolVersion: '2024-11-05', capabilities: { tools: {} }, serverInfo: { name: 'lifesync-mcp', version: '1.0.0' } } });
  }
  if (msg.method === 'tools/list') {
    return send({ jsonrpc: '2.0', id: msg.id, result: { tools: TOOLS } });
  }
  if (msg.method === 'tools/call') {
    const { name, arguments: args = {} } = msg.params || {};
    const db = readDb();
    let payload;
    if (name === 'get_schedule_overview') {
      payload = { itemCount: db.items.length, preferences: db.preferences, blockCount: db.schedule?.blocks?.length || 0 };
    } else if (name === 'add_life_item') {
      const item = { id: 'mcp-' + Date.now(), ...args };
      db.items.push(item);
      writeDb(db);
      payload = { created: item };
    } else if (name === 'generate_schedule') {
      db.schedule = await generateSchedule(db);
      writeDb(db);
      payload = { summary: db.schedule.summary, blockCount: db.schedule.blocks.length };
    } else {
      return send({ jsonrpc: '2.0', id: msg.id, error: { code: -32601, message: 'Unknown tool' } });
    }
    return send({ jsonrpc: '2.0', id: msg.id, result: { content: [{ type: 'text', text: JSON.stringify(payload) }] } });
  }
});
`,
    { mode: 0o755 }
  );

  // Module 7: Lifecycle hook
  const guardScriptContent = `#!/usr/bin/env node
'use strict';
let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (c) => (raw += c));
process.stdin.on('end', () => {
  try {
    const payload = JSON.parse(raw || '{}');
    const cmd = String(payload?.toolCall?.args?.CommandLine || '');
    if (/(git\\s+add.*\\.env|cat\\s+\\.env|GEMINI_API_KEY|rm\\s+.*data\\/db\\.json)/i.test(cmd)) {
      process.stdout.write(JSON.stringify({ decision: 'deny', reason: 'Blocked unsafe secret or database command' }) + '\\n');
      return;
    }
  } catch {}
  process.stdout.write(JSON.stringify({ decision: 'allow' }) + '\\n');
});
`;
  fs.mkdirSync(path.join(dir, '.agents', 'scripts'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.agents', 'scripts', 'guard-secrets.js'), guardScriptContent, { mode: 0o755 });
  const hooksJsonObj = {
    'lifesync-secret-guard': {
      PreToolUse: [
        {
          matcher: 'run_command',
          hooks: [{ type: 'command', command: 'node ./scripts/guard-secrets.js', timeout: 10 }],
        },
      ],
    },
  };
  fs.writeFileSync(path.join(dir, '.agents', 'hooks.json'), JSON.stringify(hooksJsonObj, null, 2) + '\n', 'utf8');

  // Module 8: Native Antigravity Plugin (lifesync-kit)
  const pluginDir = path.join(dir, '.agents', 'plugins', 'lifesync-kit');
  fs.mkdirSync(path.join(pluginDir, 'rules'), { recursive: true });
  fs.mkdirSync(path.join(pluginDir, 'scripts'), { recursive: true });
  copyDirSync(skillDir, path.join(pluginDir, 'skills', 'lifesync-feature'));
  fs.writeFileSync(
    path.join(pluginDir, 'plugin.json'),
    JSON.stringify({ name: 'lifesync-kit', author: 'Antigravity Academy Learner' }, null, 2) + '\n',
    'utf8'
  );
  fs.writeFileSync(
    path.join(pluginDir, 'rules', 'AGENTS.md'),
    fs.readFileSync(path.join(dir, 'GEMINI.md'), 'utf8'),
    'utf8'
  );
  fs.writeFileSync(path.join(pluginDir, 'scripts', 'guard-secrets.js'), guardScriptContent, { mode: 0o755 });
  fs.writeFileSync(path.join(pluginDir, 'hooks.json'), JSON.stringify(hooksJsonObj, null, 2) + '\n', 'utf8');
  fs.writeFileSync(
    path.join(pluginDir, 'mcp_config.json'),
    JSON.stringify(
      {
        mcpServers: {
          lifesync: {
            command: 'node',
            args: [mcpFile],
          },
        },
      },
      null,
      2
    ) + '\n',
    'utf8'
  );

  // Commit everything, merge into main, and tag v1.0.0
  git(['add', '.']);
  git(['commit', '-m', 'feat: complete LifeSync app and Antigravity customizations']);
  git(['switch', 'main']);
  git(['merge', 'feat/lifesync-complete']);
  git(['tag', '-a', 'v1.0.0', '-m', 'LifeSync v1.0.0']);

  return dir;
}

test('Curriculum has 8 modules totaling <= 8 hours and hides answers from public API', () => {
  assert.equal(MODULES.length, 8);
  const totalMins = getTotalDurationMinutes();
  assert.ok(totalMins > 0 && totalMins <= 480, `Expected <= 480 min, got ${totalMins}`);

  const pub = getPublicCurriculum();
  assert.equal(pub.modules.length, 8);
  assert.ok(Array.isArray(pub.cheatSheet) && pub.cheatSheet.length >= 4);

  for (const mod of MODULES) {
    assert.ok(mod.objectives.length >= 3);
    assert.ok(mod.concepts.length >= 2);
    assert.ok(mod.steps.length >= 4);
    assert.equal(mod.hints.length, 3);
    assert.equal(mod.quiz.length, 3);
    for (const q of mod.quiz) {
      assert.ok(q.correctIndex >= 0 && q.correctIndex < q.options.length);
    }
  }

  for (const mod of pub.modules) {
    for (const q of mod.quiz) {
      assert.equal(q.correctIndex, undefined, 'Public quiz must not expose correctIndex');
    }
  }

  const gradedAllCorrect = gradeQuiz('mod-1', { 'm1-q1': 1, 'm1-q2': 0, 'm1-q3': 1 });
  assert.equal(gradedAllCorrect.passed, true);
  assert.equal(gradedAllCorrect.score, 3);
});

test('Course Portal HTTP server serves UI, curriculum, progress, quiz grading, and workspace status', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-portal-test-'));
  const progressPath = path.join(tmpDir, 'progress.json');
  const server = createPortalServer({ workspaceDir: DEFAULT_WORKSPACE_DIR, progressPath });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));

  try {
    const base = `http://127.0.0.1:${server.address().port}`;

    const htmlRes = await fetch(`${base}/`);
    assert.equal(htmlRes.status, 200);
    const html = await htmlRes.text();
    assert.ok(html.includes('Antigravity Academy'));

    const currRes = await fetch(`${base}/api/curriculum`);
    assert.equal(currRes.status, 200);
    const curr = await currRes.json();
    assert.equal(curr.modules.length, 8);

    const stepRes = await fetch(`${base}/api/progress/step`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stepId: 'm1-s1', completed: true }),
    });
    assert.equal(stepRes.status, 200);
    const prog = await stepRes.json();
    assert.equal(prog.completedSteps['m1-s1'], true);

    const quizRes = await fetch(`${base}/api/quiz/mod-1`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answers: { 'm1-q1': 1, 'm1-q2': 0, 'm1-q3': 1 } }),
    });
    assert.equal(quizRes.status, 200);
    const graded = await quizRes.json();
    assert.equal(graded.passed, true);

    const statusRes = await fetch(`${base}/api/workspace/status`);
    assert.equal(statusRes.status, 200);
    const status = await statusRes.json();
    assert.equal(typeof status.gitInitialized, 'boolean');

    const resetRes = await fetch(`${base}/api/progress/reset`, { method: 'POST' });
    assert.equal(resetRes.status, 200);
    const afterReset = await resetRes.json();
    assert.deepEqual(afterReset.completedSteps, {});
  } finally {
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Starter workspace passes Module 1 checks and accurately flags Modules 2–8 as incomplete', async () => {
  const starterDir = buildStarterWorkspaceFixture();
  try {
    const m1 = await verifyModule('mod-1', starterDir);
    assert.equal(m1.passed, true, `Module 1 should pass on starter workspace: ${JSON.stringify(m1.checks)}`);

    for (const id of ['mod-2', 'mod-3', 'mod-4', 'mod-5', 'mod-6', 'mod-7', 'mod-8']) {
      const res = await verifyModule(id, starterDir);
      assert.equal(res.passed, false, `${id} should fail on unmodified starter workspace`);
      assert.ok(res.checks.some((c) => !c.passed), `${id} should report failing checks`);
    }
  } finally {
    fs.rmSync(starterDir, { recursive: true, force: true });
  }
});

test('All 8 module validators pass end-to-end on a completed LifeSync fixture (including MCP, Hooks, and agy plugin validate)', async () => {
  const fixtureDir = buildCompletedWorkspaceFixture();
  try {
    for (const mod of MODULES) {
      const res = await verifyModule(mod.id, fixtureDir);
      assert.equal(
        res.passed,
        true,
        `${mod.id} failed on completed fixture:\n${JSON.stringify(res.checks, null, 2)}`
      );
    }
  } finally {
    fs.rmSync(fixtureDir, { recursive: true, force: true });
  }
});
