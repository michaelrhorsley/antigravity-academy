'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const os = require('node:os');
const path = require('node:path');
const fs = require('node:fs');
const { createServer } = require('../src/server');

test('GET /api/health returns LifeSync health status', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lifesync-test-'));
  const prevDb = process.env.LIFESYNC_DB_PATH;
  process.env.LIFESYNC_DB_PATH = path.join(tmpDir, 'db.json');

  const server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));

  try {
    const { port } = server.address();
    const res = await fetch(`http://127.0.0.1:${port}/api/health`);
    assert.equal(res.status, 200);

    const body = await res.json();
    assert.equal(body.ok, true);
    assert.equal(body.app, 'LifeSync');
    assert.ok(body.aiMode === 'gemini' || body.aiMode === 'local');
  } finally {
    server.close();
    if (prevDb === undefined) {
      delete process.env.LIFESYNC_DB_PATH;
    } else {
      process.env.LIFESYNC_DB_PATH = prevDb;
    }
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
