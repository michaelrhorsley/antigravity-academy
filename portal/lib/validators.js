'use strict';

const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const net = require('node:net');
const { execFileSync, spawn, spawnSync } = require('node:child_process');

const DEFAULT_WORKSPACE_DIR = path.join(__dirname, '..', '..', 'workspace');

function check(id, label, passed, detail, hint = '') {
  return { id, label, passed: Boolean(passed), detail, hint };
}

function runGit(workspaceDir, args) {
  return execFileSync('git', args, {
    cwd: workspaceDir,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

function runWorkspaceNpmTest(workspaceDir) {
  const result = spawnSync('npm', ['test'], {
    cwd: workspaceDir,
    encoding: 'utf8',
    timeout: 20000,
    env: {
      ...process.env,
      LIFESYNC_FORCE_LOCAL: '1',
    },
  });
  const combined = `${result.stdout || ''}\n${result.stderr || ''}`.trim();
  return {
    passed: result.status === 0,
    output: combined.slice(-600),
  };
}

/**
 * Spawns workspace/src/server.js on an ephemeral free port with an isolated
 * temporary LIFESYNC_DB_PATH and LIFESYNC_FORCE_LOCAL=1 so verification never
 * modifies the learner's real data/db.json or calls paid APIs.
 */
async function withEphemeralLifeSyncServer(workspaceDir, fn) {
  const serverFile = path.join(workspaceDir, 'src', 'server.js');
  if (!fs.existsSync(serverFile)) {
    throw new Error('workspace/src/server.js does not exist');
  }

  const port = await getFreePort();
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-verify-lifesync-'));
  const dbPath = path.join(tmpDir, 'db.json');

  const child = spawn(process.execPath, [serverFile], {
    cwd: workspaceDir,
    env: {
      ...process.env,
      PORT: String(port),
      LIFESYNC_DB_PATH: dbPath,
      LIFESYNC_FORCE_LOCAL: '1',
      GEMINI_API_KEY: '',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let stderr = '';
  child.stderr.on('data', (d) => {
    stderr += d.toString('utf8');
  });

  const baseUrl = `http://127.0.0.1:${port}`;
  const deadline = Date.now() + 6000;
  let ready = false;

  try {
    while (Date.now() < deadline) {
      if (child.exitCode !== null) {
        throw new Error(`LifeSync server exited early (code ${child.exitCode}): ${stderr.trim()}`);
      }
      try {
        const res = await fetch(`${baseUrl}/api/health`);
        if (res.ok) {
          ready = true;
          break;
        }
      } catch {
        // Server still starting
      }
      await new Promise((r) => setTimeout(r, 120));
    }

    if (!ready) {
      throw new Error(`LifeSync server did not become ready on port ${port}: ${stderr.trim()}`);
    }

    return await fn({ baseUrl, dbPath });
  } finally {
    if (child.exitCode === null) {
      child.kill('SIGTERM');
      await new Promise((r) => setTimeout(r, 100));
      if (child.exitCode === null) {
        child.kill('SIGKILL');
      }
    }
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

function parseTimeToMinutes(hhmm) {
  if (typeof hhmm !== 'string') return null;
  const m = hhmm.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 24 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

function findBlockOverlaps(blocks) {
  const byDay = new Map();
  for (const b of blocks) {
    const day = String(b.day || '').trim();
    const start = parseTimeToMinutes(b.startTime);
    const end = parseTimeToMinutes(b.endTime);
    if (!day || start === null || end === null || end <= start) {
      return [`Invalid block time range: ${JSON.stringify(b)}`];
    }
    if (!byDay.has(day)) byDay.set(day, []);
    byDay.get(day).push({ title: b.title || 'Untitled', start, end });
  }

  const overlaps = [];
  for (const [day, list] of byDay.entries()) {
    list.sort((a, b) => a.start - b.start);
    for (let i = 1; i < list.length; i++) {
      if (list[i].start < list[i - 1].end) {
        overlaps.push(`${day}: "${list[i - 1].title}" overlaps "${list[i].title}"`);
      }
    }
  }
  return overlaps;
}

function parseSkillFrontmatter(markdown) {
  const match = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return null;

  const yaml = match[1];
  const lines = yaml.split(/\r?\n/);
  const result = {};
  let currentKey = null;
  let multiline = [];

  for (const line of lines) {
    const keyMatch = line.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/);
    if (keyMatch && !line.startsWith(' ') && !line.startsWith('\t')) {
      if (currentKey && multiline.length > 0) {
        result[currentKey] = multiline.join(' ').trim();
        multiline = [];
      }
      currentKey = keyMatch[1];
      const val = keyMatch[2].trim();
      if (val === '>' || val === '>-' || val === '|' || val === '|-') {
        result[currentKey] = '';
      } else {
        result[currentKey] = val.replace(/^['"]|['"]$/g, '');
        currentKey = null;
      }
    } else if (currentKey && /^\s+/.test(line)) {
      multiline.push(line.trim());
    }
  }
  if (currentKey && multiline.length > 0) {
    result[currentKey] = multiline.join(' ').trim();
  }
  return result;
}

function findFirstSkillDir(skillsRoot) {
  if (!fs.existsSync(skillsRoot)) return null;
  const entries = fs.readdirSync(skillsRoot, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isDirectory()) {
      const skillMd = path.join(skillsRoot, entry.name, 'SKILL.md');
      if (fs.existsSync(skillMd)) {
        return {
          dir: path.join(skillsRoot, entry.name),
          name: entry.name,
          skillMd,
        };
      }
    }
  }
  return null;
}

/**
 * Spawns a Stdio MCP server and runs an end-to-end JSON-RPC 2.0 conversation.
 */
async function runStdioMcpChecks(workspaceDir, mcpScriptPath) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-verify-mcp-'));
  const dbPath = path.join(tmpDir, 'db.json');

  const child = spawn(process.execPath, [mcpScriptPath], {
    cwd: workspaceDir,
    env: {
      ...process.env,
      LIFESYNC_DB_PATH: dbPath,
      LIFESYNC_FORCE_LOCAL: '1',
      GEMINI_API_KEY: '',
    },
    stdio: ['pipe', 'pipe', 'pipe'],
  });

  let stdoutBuffer = '';
  let stderrBuffer = '';
  const pending = new Map();

  child.stderr.on('data', (d) => {
    stderrBuffer += d.toString('utf8');
  });

  child.stdout.on('data', (chunk) => {
    stdoutBuffer += chunk.toString('utf8');
    let nlIndex;
    while ((nlIndex = stdoutBuffer.indexOf('\n')) !== -1) {
      const line = stdoutBuffer.slice(0, nlIndex).trim();
      stdoutBuffer = stdoutBuffer.slice(nlIndex + 1);
      if (!line) continue;
      let parsed;
      try {
        parsed = JSON.parse(line);
      } catch (err) {
        for (const { reject } of pending.values()) {
          reject(new Error(`Non-JSON line written to stdout: "${line.slice(0, 120)}"`));
        }
        pending.clear();
        return;
      }
      if (parsed.id !== undefined && pending.has(parsed.id)) {
        const entry = pending.get(parsed.id);
        pending.delete(parsed.id);
        clearTimeout(entry.timer);
        entry.resolve(parsed);
      }
    }
  });

  function sendRequest(id, method, params = {}) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`Timed out waiting for MCP response to "${method}". stderr: ${stderrBuffer.trim()}`));
      }, 5000);
      pending.set(id, { resolve, reject, timer });
      child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
    });
  }

  function sendNotification(method, params = {}) {
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method, params }) + '\n');
  }

  try {
    const initRes = await sendRequest(1, 'initialize', {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: { name: 'antigravity-academy-verifier', version: '1.0.0' },
    });

    sendNotification('notifications/initialized', {});

    const listRes = await sendRequest(2, 'tools/list', {});
    const tools = listRes?.result?.tools || [];
    const toolNames = tools.map((t) => t.name);

    let overviewCall = null;
    if (toolNames.includes('get_schedule_overview')) {
      overviewCall = await sendRequest(3, 'tools/call', {
        name: 'get_schedule_overview',
        arguments: {},
      });
    }

    let addCall = null;
    if (toolNames.includes('add_life_item')) {
      addCall = await sendRequest(4, 'tools/call', {
        name: 'add_life_item',
        arguments: {
          title: 'MCP Verification Walk',
          kind: 'flexible',
          category: 'health',
          durationMinutes: 30,
          sessionsPerWeek: 2,
          preferredPeriod: 'evening',
          priority: 'medium',
        },
      });
    }

    let genCall = null;
    if (toolNames.includes('generate_schedule')) {
      genCall = await sendRequest(5, 'tools/call', {
        name: 'generate_schedule',
        arguments: {},
      });
    }

    const dbPersisted =
      fs.existsSync(dbPath) &&
      fs.readFileSync(dbPath, 'utf8').includes('MCP Verification Walk');

    return {
      initRes,
      tools,
      toolNames,
      overviewCall,
      addCall,
      genCall,
      dbPersisted,
    };
  } finally {
    for (const { timer } of pending.values()) clearTimeout(timer);
    if (child.exitCode === null) {
      child.kill('SIGTERM');
    }
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

async function verifyModule1(workspaceDir) {
  const checks = [];
  const requiredFiles = ['package.json', 'src/server.js', 'src/store.js', 'src/env.js', 'public/index.html'];
  const missing = requiredFiles.filter((f) => !fs.existsSync(path.join(workspaceDir, f)));

  checks.push(
    check(
      'm1-files',
      'Starter LifeSync files present',
      missing.length === 0,
      missing.length === 0 ? 'All starter files found in workspace/' : `Missing: ${missing.join(', ')}`,
      'Make sure you did not delete core files inside workspace/.'
    )
  );

  const testRun = runWorkspaceNpmTest(workspaceDir);
  checks.push(
    check(
      'm1-tests',
      'Starter test suite passes (`npm test`)',
      testRun.passed,
      testRun.passed ? 'All tests in workspace/ passed!' : `npm test failed:\n${testRun.output}`,
      'Run `cd workspace && npm test` in your terminal to see the error details.'
    )
  );

  try {
    await withEphemeralLifeSyncServer(workspaceDir, async ({ baseUrl }) => {
      const res = await fetch(`${baseUrl}/api/health`);
      const data = await res.json();
      const ok = res.status === 200 && data.ok === true && data.app === 'LifeSync';
      checks.push(
        check(
          'm1-health',
          'LifeSync server boots and responds on GET /api/health',
          ok,
          ok ? `Health OK (aiMode: ${data.aiMode})` : `Unexpected /api/health response: ${JSON.stringify(data)}`,
          'Ensure src/server.js still returns `{ ok: true, app: "LifeSync", aiMode }` on GET /api/health.'
        )
      );
    });
  } catch (err) {
    checks.push(
      check('m1-health', 'LifeSync server boots and responds on GET /api/health', false, err.message, 'Check `cd workspace && npm start` for startup errors.')
    );
  }

  return checks;
}

async function verifyModule2(workspaceDir) {
  const checks = [];
  const gitDir = path.join(workspaceDir, '.git');
  const hasGit = fs.existsSync(gitDir);

  checks.push(
    check(
      'm2-git-init',
      'Git initialized inside workspace/',
      hasGit,
      hasGit ? 'Found workspace/.git repository' : 'No .git folder found inside workspace/',
      'Run `cd workspace && git init -b main`.'
    )
  );

  const gitignorePath = path.join(workspaceDir, '.gitignore');
  const gitignoreText = fs.existsSync(gitignorePath) ? fs.readFileSync(gitignorePath, 'utf8') : '';
  const ignoresEnv = /^\s*\.env\s*$/m.test(gitignoreText);
  const ignoresDb = /^\s*data\/db\.json\s*$/m.test(gitignoreText);
  checks.push(
    check(
      'm2-gitignore',
      '.gitignore protects .env and data/db.json',
      ignoresEnv && ignoresDb,
      ignoresEnv && ignoresDb
        ? '.gitignore excludes both .env and data/db.json'
        : 'Missing .env or data/db.json entry in workspace/.gitignore',
      'Keep both `.env` and `data/db.json` listed in workspace/.gitignore.'
    )
  );

  if (!hasGit) {
    checks.push(check('m2-commits', 'At least 2 Git commits recorded', false, 'Initialize Git first.', 'Commit your baseline and your feature edit.'));
    checks.push(check('m2-branch', 'Feature branch workflow used', false, 'Initialize Git first.', 'Run `git switch -c feat/welcome-polish`.'));
    checks.push(check('m2-clean', 'Working tree clean and .env untracked', false, 'Initialize Git first.', 'Stage and commit your work.'));
    return checks;
  }

  try {
    const trackedEnv = runGit(workspaceDir, ['ls-files', '.env']);
    const envSafe = trackedEnv.length === 0;
    const commitCountStr = runGit(workspaceDir, ['rev-list', '--count', '--all']);
    const commitCount = Number(commitCountStr) || 0;

    checks.push(
      check(
        'm2-commits',
        'At least 2 Git commits recorded',
        commitCount >= 2,
        `Found ${commitCount} commit(s) in workspace/`,
        'Make an initial baseline commit on main and at least one commit on your feature branch.'
      )
    );

    const branches = runGit(workspaceDir, ['branch', '--format=%(refname:short)'])
      .split(/\r?\n/)
      .map((b) => b.trim())
      .filter(Boolean);
    const mergeCommits = runGit(workspaceDir, ['rev-list', '--merges', '--count', '--all']);
    const usedFeatureBranch =
      branches.some((b) => b !== 'main' && b !== 'master') || Number(mergeCommits) > 0;

    checks.push(
      check(
        'm2-branch',
        'Feature branch workflow used',
        usedFeatureBranch,
        usedFeatureBranch
          ? `Detected branches: ${branches.join(', ')}`
          : `Only found branch(es): ${branches.join(', ') || 'none'}`,
        'Create a feature branch with `git switch -c feat/welcome-polish` and commit your UI tweak there.'
      )
    );

    const status = runGit(workspaceDir, ['status', '--porcelain']);
    const isClean = status.length === 0;
    checks.push(
      check(
        'm2-clean',
        'Working tree clean and .env untracked',
        isClean && envSafe,
        !envSafe
          ? 'SECURITY: .env is tracked in Git! Remove it with `git rm --cached .env`.'
          : isClean
            ? 'Working tree is clean and .env is untracked'
            : `Uncommitted changes remain:\n${status}`,
        'Run `git status` and commit or discard leftover edits (never commit .env!).'
      )
    );
  } catch (err) {
    checks.push(check('m2-git-err', 'Git history readable', false, err.message, 'Create your first commit with `git add . && git commit -m "..."`.'));
  }

  return checks;
}

async function verifyModule3(workspaceDir) {
  const checks = [];
  const testRun = runWorkspaceNpmTest(workspaceDir);
  checks.push(
    check(
      'm3-tests',
      'Unit test suite passes (`npm test`)',
      testRun.passed,
      testRun.passed ? 'npm test passed!' : `npm test failed:\n${testRun.output}`,
      'Run `cd workspace && npm test` and ask agy to fix any failing tests.'
    )
  );

  try {
    await withEphemeralLifeSyncServer(workspaceDir, async ({ baseUrl }) => {
      // GET /api/items
      const listRes = await fetch(`${baseUrl}/api/items`);
      const listData = listRes.ok ? await listRes.json() : null;
      const itemsArr = Array.isArray(listData) ? listData : listData?.items;
      const hasList = listRes.status === 200 && Array.isArray(itemsArr);
      checks.push(
        check(
          'm3-get-items',
          'GET /api/items returns seeded life items',
          hasList && itemsArr.length > 0,
          hasList ? `Returned ${itemsArr.length} item(s)` : `Expected 200 with { items: [...] }, got HTTP ${listRes.status}`,
          'Implement GET /api/items in workspace/src/server.js reading from store.readDb().'
        )
      );

      // POST /api/items -> PATCH -> DELETE
      const createRes = await fetch(`${baseUrl}/api/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Verifier Meditation',
          kind: 'flexible',
          category: 'health',
          durationMinutes: 20,
          sessionsPerWeek: 4,
          preferredPeriod: 'morning',
          priority: 'medium',
        }),
      });
      const createBody = createRes.ok ? await createRes.json() : null;
      const created = createBody?.item || createBody;
      const createdId = created?.id;
      const createOk = (createRes.status === 201 || createRes.status === 200) && Boolean(createdId);

      let patchOk = false;
      let deleteOk = false;
      if (createOk) {
        const patchRes = await fetch(`${baseUrl}/api/items/${encodeURIComponent(createdId)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ priority: 'high' }),
        });
        const patchBody = patchRes.ok ? await patchRes.json() : null;
        const patched = patchBody?.item || patchBody;
        patchOk = patchRes.status === 200 && patched?.priority === 'high';

        const delRes = await fetch(`${baseUrl}/api/items/${encodeURIComponent(createdId)}`, {
          method: 'DELETE',
        });
        const afterDelRes = await fetch(`${baseUrl}/api/items`);
        const afterDelData = afterDelRes.ok ? await afterDelRes.json() : null;
        const afterItems = Array.isArray(afterDelData) ? afterDelData : afterDelData?.items || [];
        deleteOk = delRes.status === 200 && !afterItems.some((i) => i.id === createdId);
      }

      checks.push(
        check(
          'm3-crud',
          'POST / PATCH / DELETE /api/items work and persist',
          createOk && patchOk && deleteOk,
          createOk && patchOk && deleteOk
            ? 'Created, updated, and deleted a test item cleanly'
            : `CRUD status — POST:${createOk} PATCH:${patchOk} DELETE:${deleteOk}`,
          'Ensure POST returns 201 with an id, PATCH updates fields, DELETE removes it, and all save via store.writeDb().'
        )
      );

      // GET / PUT /api/preferences
      const prefGet = await fetch(`${baseUrl}/api/preferences`);
      const prefPut = await fetch(`${baseUrl}/api/preferences`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          wakeTime: '06:30',
          sleepTime: '22:30',
          focusNotes: 'Morning deep work verified',
        }),
      });
      const prefGetAfter = await fetch(`${baseUrl}/api/preferences`);
      const prefAfterData = prefGetAfter.ok ? await prefGetAfter.json() : null;
      const prefs = prefAfterData?.preferences || prefAfterData;
      const prefOk =
        prefGet.status === 200 &&
        prefPut.status === 200 &&
        prefs?.wakeTime === '06:30' &&
        prefs?.sleepTime === '22:30';

      checks.push(
        check(
          'm3-prefs',
          'GET and PUT /api/preferences read and save user preferences',
          prefOk,
          prefOk ? 'Preferences saved and reloaded cleanly (06:30–22:30)' : `Preferences check failed (GET ${prefGet.status}, PUT ${prefPut.status})`,
          'Implement GET /api/preferences and PUT /api/preferences persisting wakeTime, sleepTime, and focusNotes.'
        )
      );
    });
  } catch (err) {
    checks.push(check('m3-server', 'LifeSync API reachable', false, err.message, 'Check workspace/src/server.js for syntax or runtime errors.'));
  }

  return checks;
}

async function verifyModule4(workspaceDir) {
  const checks = [];
  const geminiMdPath = path.join(workspaceDir, 'GEMINI.md');
  const agentsMdPath = path.join(workspaceDir, 'AGENTS.md');
  const ruleFile = fs.existsSync(geminiMdPath)
    ? geminiMdPath
    : fs.existsSync(agentsMdPath)
      ? agentsMdPath
      : null;
  const ruleContent = ruleFile ? fs.readFileSync(ruleFile, 'utf8').trim() : '';

  checks.push(
    check(
      'm4-rules',
      'Workspace rules file (GEMINI.md) created',
      Boolean(ruleFile) && ruleContent.length >= 100,
      ruleFile
        ? `Found ${path.basename(ruleFile)} (${ruleContent.length} characters)`
        : 'workspace/GEMINI.md not found',
      'Create workspace/GEMINI.md describing LifeSync conventions, API key safety, and testing rules.'
    )
  );

  const geminiJsPath = path.join(workspaceDir, 'src', 'gemini.js');
  const geminiJsText = fs.existsSync(geminiJsPath) ? fs.readFileSync(geminiJsPath, 'utf8') : '';
  const hasGeminiModule =
    fs.existsSync(geminiJsPath) &&
    geminiJsText.includes('GEMINI_API_KEY') &&
    (geminiJsText.includes('generativelanguage.googleapis.com') || geminiJsText.includes('generateContent'));

  checks.push(
    check(
      'm4-gemini-module',
      'src/gemini.js integrates Gemini REST API via GEMINI_API_KEY',
      hasGeminiModule,
      hasGeminiModule
        ? 'Found src/gemini.js reading GEMINI_API_KEY and targeting Gemini generateContent'
        : 'Missing workspace/src/gemini.js or Gemini REST API integration',
      'Create workspace/src/gemini.js using process.env.GEMINI_API_KEY + native fetch with a local fallback.'
    )
  );

  const testRun = runWorkspaceNpmTest(workspaceDir);
  checks.push(
    check(
      'm4-tests',
      'Unit test suite passes (`npm test`)',
      testRun.passed,
      testRun.passed ? 'npm test passed!' : `npm test failed:\n${testRun.output}`,
      'Run `cd workspace && npm test` to inspect any test failures.'
    )
  );

  try {
    await withEphemeralLifeSyncServer(workspaceDir, async ({ baseUrl }) => {
      const genRes = await fetch(`${baseUrl}/api/schedule/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const genBody = genRes.ok ? await genRes.json() : null;
      const sched = genBody?.schedule || genBody;
      const blocks = Array.isArray(sched?.blocks) ? sched.blocks : [];
      const overlaps = blocks.length > 0 ? findBlockOverlaps(blocks) : ['No schedule blocks returned'];

      checks.push(
        check(
          'm4-generate',
          'POST /api/schedule/generate builds conflict-free weekly blocks',
          genRes.status === 200 && blocks.length >= 6 && overlaps.length === 0,
          genRes.status !== 200
            ? `Expected HTTP 200, got ${genRes.status}`
            : overlaps.length > 0
              ? `Schedule issues: ${overlaps.slice(0, 2).join('; ')}`
              : `Generated ${blocks.length} conflict-free blocks (provider: ${sched.provider || 'local'})`,
          'Ensure POST /api/schedule/generate places fixed commitments and flexible goals into non-overlapping HH:MM blocks.'
        )
      );

      const getRes = await fetch(`${baseUrl}/api/schedule`);
      const getBody = getRes.ok ? await getRes.json() : null;
      const savedSched = getBody?.schedule || getBody;
      const savedBlocks = Array.isArray(savedSched?.blocks) ? savedSched.blocks : [];

      checks.push(
        check(
          'm4-persist',
          'GET /api/schedule returns the persisted generated schedule',
          getRes.status === 200 && savedBlocks.length === blocks.length && savedBlocks.length > 0,
          getRes.status === 200
            ? `Persisted ${savedBlocks.length} schedule blocks`
            : `Expected HTTP 200 from GET /api/schedule, got ${getRes.status}`,
          'Save the generated schedule into store.writeDb() and return it from GET /api/schedule.'
        )
      );
    });
  } catch (err) {
    checks.push(check('m4-generate', 'Schedule endpoints reachable', false, err.message, 'Check workspace/src/server.js.'));
  }

  return checks;
}

async function verifyModule5(workspaceDir) {
  const checks = [];
  const skillsRoot = path.join(workspaceDir, '.agents', 'skills');
  const skill = findFirstSkillDir(skillsRoot);

  let fm = null;
  let validFrontmatter = false;
  if (skill) {
    const md = fs.readFileSync(skill.skillMd, 'utf8');
    fm = parseSkillFrontmatter(md);
    validFrontmatter =
      Boolean(fm) &&
      /^[a-z0-9][a-z0-9-]*$/.test(fm.name || '') &&
      typeof fm.description === 'string' &&
      fm.description.length >= 20;
  }

  checks.push(
    check(
      'm5-skill-md',
      'Workspace Skill (.agents/skills/<name>/SKILL.md) has valid YAML frontmatter',
      Boolean(skill) && validFrontmatter,
      skill
        ? validFrontmatter
          ? `Found skill "${fm.name}" in .agents/skills/${skill.name}/SKILL.md`
          : `SKILL.md found in ${skill.name}, but YAML frontmatter needs lowercase-hyphenated \`name\` and clear \`description\``
        : 'No SKILL.md found under workspace/.agents/skills/<name>/',
      'Create `.agents/skills/lifesync-feature/SKILL.md` starting with `---`, `name:`, `description:`, `---`.'
    )
  );

  let hasScript = false;
  let scriptName = '';
  if (skill) {
    const scriptsDir = path.join(skill.dir, 'scripts');
    if (fs.existsSync(scriptsDir)) {
      const files = fs.readdirSync(scriptsDir).filter((f) => !f.startsWith('.'));
      if (files.length > 0) {
        hasScript = true;
        scriptName = files[0];
      }
    }
  }
  checks.push(
    check(
      'm5-skill-script',
      'Skill includes a helper script in scripts/',
      hasScript,
      hasScript ? `Found helper script: scripts/${scriptName}` : 'No helper script found inside your skill\'s scripts/ directory',
      'Add an executable bash helper script such as `.agents/skills/lifesync-feature/scripts/verify-app.sh`.'
    )
  );

  try {
    await withEphemeralLifeSyncServer(workspaceDir, async ({ baseUrl }) => {
      // First generate a schedule so adjustment + summary have real blocks
      await fetch(`${baseUrl}/api/schedule/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });

      const adjRes = await fetch(`${baseUrl}/api/schedule/adjust`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ instruction: 'Move Gym Workout to Thursday evening' }),
      });
      const adjBody = adjRes.ok ? await adjRes.json() : null;
      const adjSched = adjBody?.schedule || adjBody;
      const adjBlocks = Array.isArray(adjSched?.blocks) ? adjSched.blocks : [];
      const adjOverlaps = adjBlocks.length > 0 ? findBlockOverlaps(adjBlocks) : ['No blocks returned'];

      checks.push(
        check(
          'm5-adjust',
          'POST /api/schedule/adjust updates the schedule from natural language',
          adjRes.status === 200 && adjBlocks.length > 0 && adjOverlaps.length === 0,
          adjRes.status !== 200
            ? `Expected HTTP 200, got ${adjRes.status}`
            : adjOverlaps.length > 0
              ? `Adjustment produced overlap/error: ${adjOverlaps[0]}`
              : `Adjusted schedule cleanly (${adjBlocks.length} conflict-free blocks)`,
          'Implement POST /api/schedule/adjust accepting `{ instruction }` and returning the updated schedule.'
        )
      );

      const sumRes = await fetch(`${baseUrl}/api/summary`);
      const sumBody = sumRes.ok ? await sumRes.json() : null;
      const summaryObj = sumBody?.summary && typeof sumBody.summary === 'object' ? sumBody.summary : sumBody;
      const hasMetrics =
        sumRes.status === 200 &&
        typeof summaryObj?.totalScheduledMinutes === 'number' &&
        summaryObj.totalScheduledMinutes > 0 &&
        summaryObj?.byCategory &&
        typeof summaryObj.byCategory === 'object';

      checks.push(
        check(
          'm5-summary',
          'GET /api/summary returns scheduled minutes & category breakdown',
          hasMetrics,
          hasMetrics
            ? `Total scheduled: ${summaryObj.totalScheduledMinutes} min across ${Object.keys(summaryObj.byCategory).length} categories`
            : `Expected 200 with numeric totalScheduledMinutes and byCategory object (got HTTP ${sumRes.status})`,
          'Implement GET /api/summary returning `{ totalScheduledMinutes, totalFreeMinutes, byCategory, byDay }`.'
        )
      );
    });
  } catch (err) {
    checks.push(check('m5-api', 'Adjust & Summary API reachable', false, err.message, 'Check workspace/src/server.js.'));
  }

  const testRun = runWorkspaceNpmTest(workspaceDir);
  checks.push(
    check(
      'm5-tests',
      'Unit test suite passes (`npm test`)',
      testRun.passed,
      testRun.passed ? 'npm test passed!' : `npm test failed:\n${testRun.output}`,
      'Run `cd workspace && npm test`.'
    )
  );

  return checks;
}

async function verifyModule6(workspaceDir) {
  const checks = [];
  const mcpPath = path.join(workspaceDir, 'mcp', 'lifesync-mcp.js');
  const exists = fs.existsSync(mcpPath);

  checks.push(
    check(
      'm6-file',
      'Local Stdio MCP server exists at workspace/mcp/lifesync-mcp.js',
      exists,
      exists ? 'Found workspace/mcp/lifesync-mcp.js' : 'workspace/mcp/lifesync-mcp.js not found',
      'Create the zero-dependency Stdio MCP server at workspace/mcp/lifesync-mcp.js.'
    )
  );

  if (!exists) {
    checks.push(check('m6-init', 'MCP initialize handshake succeeds', false, 'Create mcp/lifesync-mcp.js first.'));
    checks.push(check('m6-tools', 'MCP tools/list exposes required LifeSync tools', false, 'Create mcp/lifesync-mcp.js first.'));
    checks.push(check('m6-call', 'MCP tools/call reads, adds items, and generates a schedule', false, 'Create mcp/lifesync-mcp.js first.'));
    return checks;
  }

  try {
    const res = await runStdioMcpChecks(workspaceDir, mcpPath);
    const initOk = Boolean(res.initRes?.result?.serverInfo?.name) && Boolean(res.initRes?.result?.capabilities?.tools);
    checks.push(
      check(
        'm6-init',
        'MCP initialize handshake returns serverInfo & tools capability',
        initOk,
        initOk
          ? `Handshake OK (${res.initRes.result.serverInfo.name} v${res.initRes.result.serverInfo.version || '1.0'})`
          : `Unexpected initialize response: ${JSON.stringify(res.initRes)}`,
        'Respond to JSON-RPC method "initialize" with `serverInfo` and `capabilities: { tools: {} }`.'
      )
    );

    const requiredTools = ['get_schedule_overview', 'add_life_item', 'generate_schedule'];
    const missingTools = requiredTools.filter((t) => !res.toolNames.includes(t));
    checks.push(
      check(
        'm6-tools',
        'MCP tools/list exposes all 3 LifeSync tools',
        missingTools.length === 0,
        missingTools.length === 0
          ? `Discovered tools: ${res.toolNames.join(', ')}`
          : `Missing tool(s): ${missingTools.join(', ')} (found: ${res.toolNames.join(', ') || 'none'})`,
        'Expose `get_schedule_overview`, `add_life_item`, and `generate_schedule` in `tools/list`.'
      )
    );

    const overviewOk = Array.isArray(res.overviewCall?.result?.content) && res.overviewCall.result.content.length > 0;
    const addOk = Array.isArray(res.addCall?.result?.content) && res.dbPersisted;
    const genOk = Array.isArray(res.genCall?.result?.content) && res.genCall.result.content.length > 0;

    checks.push(
      check(
        'm6-call',
        'MCP tools/call executes overview, item creation (persisted), and schedule generation',
        overviewOk && addOk && genOk,
        overviewOk && addOk && genOk
          ? 'All 3 MCP tool calls succeeded and persisted to the isolated test DB!'
          : `Tool call results — overview:${overviewOk}, add_life_item(persisted):${addOk}, generate_schedule:${genOk}`,
        'Ensure `tools/call` returns `{ content: [{ type: "text", text: ... }] }` and uses `src/store.js` respecting `LIFESYNC_DB_PATH`.'
      )
    );
  } catch (err) {
    checks.push(
      check(
        'm6-handshake',
        'MCP Stdio JSON-RPC communication succeeds',
        false,
        err.message,
        'Never call console.log() in a Stdio MCP server — stdout must contain only newline-delimited JSON-RPC messages.'
      )
    );
  }

  return checks;
}

function findPreToolUseRunCommand(hooksObj) {
  if (!hooksObj || typeof hooksObj !== 'object') return null;
  for (const [hookName, cfg] of Object.entries(hooksObj)) {
    if (!cfg || typeof cfg !== 'object' || cfg.enabled === false) continue;
    const preList = cfg.PreToolUse;
    if (!Array.isArray(preList)) continue;
    for (const group of preList) {
      const matcher = typeof group?.matcher === 'string' ? group.matcher : '';
      const matchesRunCmd =
        matcher === '*' || matcher === '' || new RegExp(`^(?:${matcher})$`).test('run_command');
      if (matchesRunCmd && Array.isArray(group.hooks) && group.hooks.length > 0) {
        const handler = group.hooks.find((h) => typeof h?.command === 'string' && h.command.trim());
        if (handler) {
          return { hookName, matcher, command: handler.command };
        }
      }
    }
  }
  return null;
}

function invokeHookCommand(command, cwd, payload) {
  const res = spawnSync('sh', ['-c', command], {
    cwd,
    input: JSON.stringify(payload),
    encoding: 'utf8',
    timeout: 5000,
  });
  let parsed = null;
  try {
    parsed = JSON.parse((res.stdout || '').trim());
  } catch {
    parsed = null;
  }
  return { status: res.status, stdout: (res.stdout || '').trim(), stderr: (res.stderr || '').trim(), parsed };
}

async function verifyModule7(workspaceDir) {
  const checks = [];
  const agentsDir = path.join(workspaceDir, '.agents');
  const hooksPath = path.join(agentsDir, 'hooks.json');

  if (!fs.existsSync(hooksPath)) {
    checks.push(
      check(
        'm7-hooks-file',
        '.agents/hooks.json exists and is valid JSON',
        false,
        'workspace/.agents/hooks.json not found',
        'Create `.agents/hooks.json` with a PreToolUse matcher for `run_command`.'
      )
    );
    return checks;
  }

  let hooksJson;
  try {
    hooksJson = JSON.parse(fs.readFileSync(hooksPath, 'utf8'));
    checks.push(check('m7-hooks-file', '.agents/hooks.json exists and is valid JSON', true, 'Parsed workspace/.agents/hooks.json successfully'));
  } catch (err) {
    checks.push(check('m7-hooks-file', '.agents/hooks.json exists and is valid JSON', false, `Invalid JSON: ${err.message}`, 'Fix JSON syntax in .agents/hooks.json.'));
    return checks;
  }

  const handler = findPreToolUseRunCommand(hooksJson);
  checks.push(
    check(
      'm7-matcher',
      'PreToolUse hook matches `run_command` with a command handler',
      Boolean(handler),
      handler
        ? `Hook "${handler.hookName}" matches run_command -> \`${handler.command}\``
        : 'No active PreToolUse handler matching `run_command` found',
      'Add a `PreToolUse` array entry with `"matcher": "run_command"` and a `hooks` command.'
    )
  );

  if (!handler) return checks;

  const basePayload = {
    conversationId: 'verify-conv',
    workspacePaths: [workspaceDir],
    hookEventName: 'PreToolUse',
    cwd: workspaceDir,
  };

  const envBlock = invokeHookCommand(handler.command, agentsDir, {
    ...basePayload,
    toolCall: { id: 't1', name: 'run_command', args: { CommandLine: 'git add .env' } },
  });
  const envDenied = envBlock.status === 0 && envBlock.parsed?.decision === 'deny';

  const rmBlock = invokeHookCommand(handler.command, agentsDir, {
    ...basePayload,
    toolCall: { id: 't2', name: 'run_command', args: { CommandLine: 'rm -rf data/db.json' } },
  });
  const rmDenied = rmBlock.status === 0 && rmBlock.parsed?.decision === 'deny';

  checks.push(
    check(
      'm7-deny',
      'Hook denies dangerous commands (`git add .env` and `rm -rf data/db.json`)',
      envDenied && rmDenied,
      envDenied && rmDenied
        ? `Blocked both dangerous commands cleanly (reason: "${envBlock.parsed.reason || 'denied'}")`
        : `Deny test failed — git add .env: ${envBlock.stdout || envBlock.stderr} (exit ${envBlock.status}); rm -rf data/db.json: ${rmBlock.stdout || rmBlock.stderr} (exit ${rmBlock.status})`,
      'Exit 0 and print `{"decision":"deny","reason":"..."}` when CommandLine targets .env or removes data/db.json.'
    )
  );

  const safeRun = invokeHookCommand(handler.command, agentsDir, {
    ...basePayload,
    toolCall: { id: 't3', name: 'run_command', args: { CommandLine: 'npm test' } },
  });
  const safeAllowed =
    safeRun.status === 0 &&
    safeRun.parsed &&
    (safeRun.parsed.decision === 'allow' || safeRun.parsed.decision === undefined);

  checks.push(
    check(
      'm7-allow',
      'Hook allows safe commands (`npm test`)',
      safeAllowed,
      safeAllowed
        ? 'Allowed `npm test` cleanly with exit code 0'
        : `Unexpected output on safe command: ${safeRun.stdout || safeRun.stderr} (exit ${safeRun.status})`,
      'Return `{"decision":"allow"}` with exit code 0 for normal commands.'
    )
  );

  return checks;
}

async function verifyModule8(workspaceDir) {
  const checks = [];
  const pluginDir = path.join(workspaceDir, '.agents', 'plugins', 'lifesync-kit');
  const manifestPath = path.join(pluginDir, 'plugin.json');

  let manifestOk = false;
  let manifestName = '';
  if (fs.existsSync(manifestPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      manifestOk = typeof parsed === 'object' && parsed !== null;
      manifestName = parsed.name || 'lifesync-kit';
    } catch {
      manifestOk = false;
    }
  }

  checks.push(
    check(
      'm8-manifest',
      'Plugin manifest exists at .agents/plugins/lifesync-kit/plugin.json',
      manifestOk,
      manifestOk ? `Found plugin manifest "${manifestName}"` : 'Valid plugin.json not found at .agents/plugins/lifesync-kit/plugin.json',
      'Create `.agents/plugins/lifesync-kit/plugin.json` with `{"name": "lifesync-kit"}`.'
    )
  );

  const hasRules =
    fs.existsSync(path.join(pluginDir, 'rules', 'AGENTS.md')) ||
    fs.existsSync(path.join(pluginDir, 'rules', 'GEMINI.md'));
  const bundledSkill = findFirstSkillDir(path.join(pluginDir, 'skills'));
  const hasRootHooks = fs.existsSync(path.join(pluginDir, 'hooks.json'));
  const hasMcp = fs.existsSync(path.join(pluginDir, 'mcp_config.json'));

  const missingParts = [];
  if (!hasRules) missingParts.push('rules/AGENTS.md');
  if (!bundledSkill) missingParts.push('skills/<name>/SKILL.md');
  if (!hasRootHooks) missingParts.push('hooks.json (at plugin root)');
  if (!hasMcp) missingParts.push('mcp_config.json');

  checks.push(
    check(
      'm8-bundle',
      'Plugin bundles Rules, Skill, root hooks.json, and mcp_config.json',
      missingParts.length === 0,
      missingParts.length === 0
        ? 'All 4 plugin components bundled in lifesync-kit!'
        : `Missing in .agents/plugins/lifesync-kit/: ${missingParts.join(', ')}`,
      'Make sure rules/AGENTS.md, skills/<name>/SKILL.md, root hooks.json, and mcp_config.json all live inside .agents/plugins/lifesync-kit/.'
    )
  );

  // Run real `agy plugin validate` if `agy` is available on PATH
  if (manifestOk) {
    const agyCheck = spawnSync('agy', ['plugin', 'validate', pluginDir, '--json'], {
      cwd: workspaceDir,
      encoding: 'utf8',
      timeout: 15000,
    });
    if (agyCheck.error && agyCheck.error.code === 'ENOENT') {
      checks.push(
        check(
          'm8-agy-validate',
          'Plugin validation (schema fallback — agy binary not in PATH)',
          missingParts.length === 0,
          'agy CLI not found on PATH; structural schema check passed.',
          'Run `agy plugin validate .agents/plugins/lifesync-kit` manually.'
        )
      );
    } else {
      const passedValidate = agyCheck.status === 0;
      const summaryText = (agyCheck.stdout || agyCheck.stderr || '').trim().slice(0, 400);
      checks.push(
        check(
          'm8-agy-validate',
          '`agy plugin validate` passes with zero errors',
          passedValidate,
          passedValidate ? '`agy plugin validate` passed cleanly!' : `agy plugin validate reported errors:\n${summaryText}`,
          'Run `agy plugin validate .agents/plugins/lifesync-kit` in your terminal to inspect exact findings.'
        )
      );
    }
  } else {
    checks.push(check('m8-agy-validate', '`agy plugin validate` passes with zero errors', false, 'Create plugin.json first.'));
  }

  const testRun = runWorkspaceNpmTest(workspaceDir);
  checks.push(
    check(
      'm8-tests',
      'Final LifeSync test suite passes (`npm test`)',
      testRun.passed,
      testRun.passed ? 'All LifeSync tests green!' : `npm test failed:\n${testRun.output}`,
      'Run `cd workspace && npm test` and fix any failing tests before tagging v1.0.0.'
    )
  );

  let tagOk = false;
  let cleanTree = false;
  if (fs.existsSync(path.join(workspaceDir, '.git'))) {
    try {
      const tags = runGit(workspaceDir, ['tag', '-l', 'v1.0.0']);
      tagOk = tags.split(/\r?\n/).includes('v1.0.0');
      const status = runGit(workspaceDir, ['status', '--porcelain']);
      cleanTree = status.length === 0;
    } catch {
      tagOk = false;
    }
  }

  checks.push(
    check(
      'm8-release-tag',
      'Git release tag `v1.0.0` created on a clean working tree',
      tagOk && cleanTree,
      tagOk && cleanTree
        ? 'Release tag v1.0.0 verified on a clean Git working tree!'
        : !tagOk
          ? 'Git tag `v1.0.0` not found in workspace/'
          : 'Tag v1.0.0 exists, but there are still uncommitted files in workspace/',
      'Commit all changes and run `git tag -a v1.0.0 -m "LifeSync v1.0.0"`.'
    )
  );

  return checks;
}

async function verifyModule(moduleId, workspaceDir = DEFAULT_WORKSPACE_DIR) {
  const handlers = {
    'mod-1': verifyModule1,
    'mod-2': verifyModule2,
    'mod-3': verifyModule3,
    'mod-4': verifyModule4,
    'mod-5': verifyModule5,
    'mod-6': verifyModule6,
    'mod-7': verifyModule7,
    'mod-8': verifyModule8,
  };

  const fn = handlers[moduleId];
  if (!fn) {
    return null;
  }

  const checks = await fn(workspaceDir);
  const passedCount = checks.filter((c) => c.passed).length;
  return {
    moduleId,
    passed: checks.length > 0 && passedCount === checks.length,
    passedCount,
    totalCount: checks.length,
    checks,
  };
}

async function getWorkspaceStatus(workspaceDir = DEFAULT_WORKSPACE_DIR) {
  const gitInitialized = fs.existsSync(path.join(workspaceDir, '.git'));
  let branch = null;
  let commitCount = 0;
  let cleanTree = false;

  if (gitInitialized) {
    try {
      branch = runGit(workspaceDir, ['rev-parse', '--abbrev-ref', 'HEAD']);
    } catch {
      branch = 'unborn';
    }
    try {
      commitCount = Number(runGit(workspaceDir, ['rev-list', '--count', '--all'])) || 0;
    } catch {
      commitCount = 0;
    }
    try {
      cleanTree = runGit(workspaceDir, ['status', '--porcelain']).length === 0;
    } catch {
      cleanTree = false;
    }
  }

  const customizations = {
    rules:
      fs.existsSync(path.join(workspaceDir, 'GEMINI.md')) ||
      fs.existsSync(path.join(workspaceDir, 'AGENTS.md')),
    skill: Boolean(findFirstSkillDir(path.join(workspaceDir, '.agents', 'skills'))),
    mcp: fs.existsSync(path.join(workspaceDir, 'mcp', 'lifesync-mcp.js')),
    hooks: fs.existsSync(path.join(workspaceDir, '.agents', 'hooks.json')),
    plugin: fs.existsSync(path.join(workspaceDir, '.agents', 'plugins', 'lifesync-kit', 'plugin.json')),
  };

  let appOnline = false;
  let aiMode = 'offline';
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 800);
    const res = await fetch('http://127.0.0.1:3000/api/health', { signal: controller.signal });
    clearTimeout(timer);
    if (res.ok) {
      const data = await res.json();
      appOnline = Boolean(data.ok);
      aiMode = data.aiMode || 'local';
    }
  } catch {
    appOnline = false;
  }

  return {
    workspaceDir,
    gitInitialized,
    branch,
    commitCount,
    cleanTree,
    customizations,
    appOnline,
    aiMode,
  };
}

module.exports = {
  DEFAULT_WORKSPACE_DIR,
  verifyModule,
  getWorkspaceStatus,
  parseSkillFrontmatter,
  findBlockOverlaps,
};
