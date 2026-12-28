// utils/db.js
// SQLite database for persistent data (starting with warnings).
//
// Why SQLite: it is a single file (data/ultron.db), needs no separate server,
// and is plenty fast for a bot like this. better-sqlite3 is synchronous, so you
// call these functions without await.
//
// Why Discord IDs are stored as TEXT: IDs are 64-bit "snowflakes" and are
// bigger than JavaScript's safe integer limit. Strings never lose precision.

const Database = require('better-sqlite3');
const fs = require('node:fs');
const path = require('node:path');

const dataDir = path.join(__dirname, '..', 'data');
fs.mkdirSync(dataDir, { recursive: true });

const db = new Database(path.join(dataDir, 'ultron.db'));
db.pragma('journal_mode = WAL'); // safer and faster for frequent writes

db.exec(`
  CREATE TABLE IF NOT EXISTS warnings (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    guild_id     TEXT    NOT NULL,
    user_id      TEXT    NOT NULL,
    moderator_id TEXT    NOT NULL,
    reason       TEXT    NOT NULL,
    created_at   INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_warnings_guild_user ON warnings (guild_id, user_id);
`);

// Prepared statements are compiled once and reused (faster, and they protect
// against SQL injection because values are passed separately from the query).
const insertWarning = db.prepare(
  'INSERT INTO warnings (guild_id, user_id, moderator_id, reason, created_at) VALUES (?, ?, ?, ?, ?)'
);
const countWarnings = db.prepare(
  'SELECT COUNT(*) AS total FROM warnings WHERE guild_id = ? AND user_id = ?'
);
const selectWarnings = db.prepare(
  'SELECT id, moderator_id, reason, created_at FROM warnings WHERE guild_id = ? AND user_id = ? ORDER BY id DESC'
);
const deleteWarnings = db.prepare(
  'DELETE FROM warnings WHERE guild_id = ? AND user_id = ?'
);

// Adds a warning and returns the member's new total in this server.
function addWarning(guildId, userId, moderatorId, reason) {
  insertWarning.run(guildId, userId, moderatorId, reason, Date.now());
  return countWarnings.get(guildId, userId).total;
}

// Newest first.
function getWarnings(guildId, userId) {
  return selectWarnings.all(guildId, userId);
}

// Returns how many warnings were removed.
function clearWarnings(guildId, userId) {
  return deleteWarnings.run(guildId, userId).changes;
}

// Close cleanly when the process exits so the WAL file is flushed.
process.on('exit', () => db.close());

// ---------------------------------------------------------------------------
// Per-server settings (welcome messages, auto-role, ...)
// One row per server. A NULL column means "not set".
// ---------------------------------------------------------------------------
db.exec(`
  CREATE TABLE IF NOT EXISTS guild_settings (
    guild_id           TEXT PRIMARY KEY,
    welcome_channel_id TEXT,
    welcome_message    TEXT,
    autorole_id        TEXT
  );
`);

// Columns added after the table first existed. CREATE TABLE IF NOT EXISTS won't
// add them to an old database, so add each one here if it is missing.
const existingColumns = db.prepare('PRAGMA table_info(guild_settings)').all().map((c) => c.name);
if (!existingColumns.includes('log_channel_id')) {
  db.exec('ALTER TABLE guild_settings ADD COLUMN log_channel_id TEXT');
}

// Only these columns may be changed. Column names cannot be passed as "?"
// parameters, so we check them against this fixed list instead.
const SETTING_COLUMNS = ['welcome_channel_id', 'welcome_message', 'autorole_id', 'log_channel_id'];

const ensureSettingsRow = db.prepare('INSERT OR IGNORE INTO guild_settings (guild_id) VALUES (?)');
const selectSettings = db.prepare('SELECT * FROM guild_settings WHERE guild_id = ?');

// Always returns an object, even for servers that never ran /setup.
function getGuildSettings(guildId) {
  return (
    selectSettings.get(guildId) || {
      guild_id: guildId,
      welcome_channel_id: null,
      welcome_message: null,
      autorole_id: null,
      log_channel_id: null,
    }
  );
}

// updateGuildSettings('123', { welcome_channel_id: '456' })
// Pass null as a value to clear a setting.
function updateGuildSettings(guildId, fields) {
  const columns = Object.keys(fields);
  for (const column of columns) {
    if (!SETTING_COLUMNS.includes(column)) throw new Error(`Unknown setting: ${column}`);
  }
  if (columns.length === 0) return;

  ensureSettingsRow.run(guildId);
  const assignments = columns.map((column) => `${column} = ?`).join(', ');
  db.prepare(`UPDATE guild_settings SET ${assignments} WHERE guild_id = ?`).run(
    ...columns.map((column) => fields[column]),
    guildId
  );
}

module.exports = {
  db,
  addWarning,
  getWarnings,
  clearWarnings,
  getGuildSettings,
  updateGuildSettings,
};
