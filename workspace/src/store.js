'use strict';

const fs = require('node:fs');
const path = require('node:path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const SAMPLE_DATA_PATH = path.join(DATA_DIR, 'sample-data.json');
const DEFAULT_DB_PATH = path.join(DATA_DIR, 'db.json');

/**
 * Resolves the active database file path.
 * Tests and MCP verification set LIFESYNC_DB_PATH so they never
 * overwrite your personal data/db.json file.
 */
function getDbPath(customPath) {
  return customPath || process.env.LIFESYNC_DB_PATH || DEFAULT_DB_PATH;
}

/**
 * Ensures the JSON database exists, seeding it from sample-data.json on first run.
 */
function ensureDb(customPath) {
  const dbPath = getDbPath(customPath);
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(dbPath)) {
    const seed = fs.readFileSync(SAMPLE_DATA_PATH, 'utf8');
    fs.writeFileSync(dbPath, seed, 'utf8');
  }
  return dbPath;
}

/**
 * Reads and parses the full LifeSync database object.
 */
function readDb(customPath) {
  const dbPath = ensureDb(customPath);
  const raw = fs.readFileSync(dbPath, 'utf8');
  return JSON.parse(raw);
}

/**
 * Persists the updated database object atomically to disk.
 */
function writeDb(data, customPath) {
  const dbPath = ensureDb(customPath);
  const tmpPath = `${dbPath}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2) + '\n', 'utf8');
  fs.renameSync(tmpPath, dbPath);
  return data;
}

module.exports = {
  getDbPath,
  ensureDb,
  readDb,
  writeDb,
};
