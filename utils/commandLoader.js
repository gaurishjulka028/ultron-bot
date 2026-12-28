// utils/commandLoader.js
// Finds every command file under commands/, at any folder depth.
// Used by both app.js (to run commands) and deploy-commands.js (to register them),
// so the two can never disagree about which commands exist.

const fs = require('node:fs');
const path = require('node:path');

function walk(dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walk(fullPath));
    else if (entry.isFile() && entry.name.endsWith('.js')) files.push(fullPath);
  }
  return files;
}

// Returns [{ command, category, file }].
// category = the first folder under commands/ (e.g. "moderation").
// A broken file is logged and skipped instead of crashing the whole bot.
function loadCommandModules(commandsDir) {
  const loaded = [];

  for (const file of walk(commandsDir)) {
    const relative = path.relative(commandsDir, file);
    const parts = relative.split(path.sep);
    const category = parts.length > 1 ? parts[0] : 'general';

    let command;
    try {
      command = require(file);
    } catch (error) {
      console.error(`[COMMAND] ❌ Failed to load ${relative}:`, error.message);
      continue;
    }

    if (!command || !command.data || typeof command.execute !== 'function') {
      console.warn(`[COMMAND] ⚠️ Skipped ${relative}: missing "data" or "execute".`);
      continue;
    }

    loaded.push({ command, category, file });
  }

  return loaded;
}

module.exports = { loadCommandModules };
