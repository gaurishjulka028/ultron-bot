// deploy-commands.js
// Registers your slash commands with Discord.
//
//   node deploy-commands.js            -> guild-only (instant, for testing in GUILD_ID)
//   node deploy-commands.js --global   -> every server the bot is in (can take a while to appear)
//   node deploy-commands.js --clear    -> removes all commands from the chosen target
//   (combine: --global --clear)
//
// IMPORTANT: this uses a "bulk overwrite" (PUT). Whatever is registered at the
// target is REPLACED by exactly the commands in your commands/ folder. That is
// what you want, but it means any old command not in your files will disappear.

require('dotenv').config();

const path = require('node:path');
const { REST, Routes } = require('discord.js');
const { loadCommandModules } = require('./utils/commandLoader');

const { TOKEN, CLIENT_ID, GUILD_ID } = process.env;
const flags = new Set(process.argv.slice(2));
const isGlobal = flags.has('--global');
const isClear = flags.has('--clear');

if (!TOKEN || !CLIENT_ID) {
  console.error('[DEPLOY] ❌ TOKEN and CLIENT_ID must be set in .env');
  process.exit(1);
}
if (!isGlobal && !GUILD_ID) {
  console.error('[DEPLOY] ❌ GUILD_ID must be set in .env for guild deployment (or use --global)');
  process.exit(1);
}

const body = isClear
  ? []
  : loadCommandModules(path.join(__dirname, 'commands')).map(({ command }) => command.data.toJSON());

const rest = new REST({ version: '10' }).setToken(TOKEN);
const route = isGlobal
  ? Routes.applicationCommands(CLIENT_ID)
  : Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID);
const target = isGlobal ? 'GLOBAL' : `guild ${GUILD_ID}`;

(async () => {
  console.log(`[DEPLOY] ${isClear ? 'Clearing' : `Deploying ${body.length} commands to`} ${target}...`);
  const result = await rest.put(route, { body });
  console.log(`[DEPLOY] ✅ Done. ${target} now has ${result.length} commands.`);
})().catch((error) => {
  console.error('[DEPLOY] ❌ Failed:', error.message);
  process.exit(1);
});
