require('dotenv').config();
const { Client, GatewayIntentBits, Collection } = require('discord.js');
const { LavalinkManager } = require('lavalink-client');
const fs = require('node:fs');
const path = require('node:path');
const { loadCommandModules } = require('./utils/commandLoader');

// Intents ULTRON connects with. Only the ones it really uses.
//   Guilds           -> servers, channels, roles, slash commands
//   GuildVoiceStates -> music (Lavalink needs to know who is in voice)
//   GuildMembers     -> PRIVILEGED. Welcome messages and auto-role (member join events).
//                       Turn on with ENABLE_MEMBERS_INTENT=true in .env.
//   GuildMessages +
//   MessageContent   -> PRIVILEGED (content). AutoMod reads messages to find spam, links,
//                       invites and blocked words. Turn on with ENABLE_MESSAGE_CONTENT_INTENT=true.
// Enable each privileged intent in the Developer Portal (Bot tab) first, otherwise login
// fails with "Used disallowed intents". Presence is intentionally NOT used.
const intents = [
  GatewayIntentBits.Guilds,
  GatewayIntentBits.GuildVoiceStates,
];
if (process.env.ENABLE_MEMBERS_INTENT === 'true') intents.push(GatewayIntentBits.GuildMembers);
if (process.env.ENABLE_MESSAGE_CONTENT_INTENT === 'true') {
  intents.push(GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent);
}

const client = new Client({ intents });

// ========== LAVALINK NODES ==========
const { getLavalinkNodes } = require('./utils/lavalinkNodes');
const nodes = getLavalinkNodes();
if (!nodes.length) {
  console.error('[LAVALINK] Configure a node in .env before starting ULTRON.');
  process.exit(1);
}

// ========== LAVALINK MANAGER ==========
client.lavalink = new LavalinkManager({
  nodes,
  sendToShard: (guildId, payload) => {
    const guild = client.guilds.cache.get(guildId);
    if (guild) guild.shard.send(payload);
  },
  client: {
    id: process.env.CLIENT_ID,
    username: 'ULTRON',
  },
  autoSkipOnResolveError: true,
  playerOptions: {
    applyVolumeAsFilter: false,
    clientBasedPositionUpdateInterval: 50,
    defaultSearchPlatform: 'ytsearch',
    volumeDecrementer: 0.75,
    onDisconnect: {
      autoReconnect: true,
      destroyPlayer: false,
    },
    onEmptyQueue: {
      destroyAfterMs: 30_000,
    },
  },
});

// ========== LAVALINK EVENTS ==========
client.lavalink.nodeManager.on('connect', (node) => {
  console.log(`[LAVALINK] ✅ Node "${node.id}" connected`);
});

client.lavalink.nodeManager.on('disconnect', (node) => {
  console.log(`[LAVALINK] ⚠️ Node "${node.id}" disconnected`);
});

client.lavalink.nodeManager.on('error', (node, error) => {
  // Some errors have an empty message, so fall back to the error code or the error itself.
  console.error(`[LAVALINK] ❌ Node "${node.id}" error:`, (error && (error.message || error.code)) || error);
});

// Forward Discord voice events to Lavalink — CRITICAL
client.on('raw', (data) => client.lavalink.sendRawData(data));

// Playback diagnostics: prints WHY a track failed instead of silently moving on.
client.lavalink.on('trackError', (player, track, payload) => {
  const ex = (payload && payload.exception) || {};
  console.error(
    `[LAVALINK] ❌ Track error: "${track && track.info && track.info.title}" | ` +
    `severity=${ex.severity} | message=${ex.message} | cause=${ex.cause}`
  );
});
client.lavalink.on('trackStuck', (player, track, payload) => {
  console.error(
    `[LAVALINK] ⚠️ Track stuck: "${track && track.info && track.info.title}" | threshold=${payload && payload.thresholdMs}ms`
  );
});
client.lavalink.on('trackEnd', (player, track, payload) => {
  console.log(`[LAVALINK] ℹ️ Track ended: "${track && track.info && track.info.title}" | reason=${payload && payload.reason}`);
});

// ========== PLAYER EVENTS ==========
require('./events/playerEvents')(client);

// ========== COMMAND HANDLER ==========
// Uses utils/commandLoader.js, which also finds commands in nested folders.
client.commands = new Collection();

for (const { command, category } of loadCommandModules(path.join(__dirname, 'commands'))) {
  command.category = category;
  client.commands.set(command.data.name, command);
  console.log(`[COMMAND] ✅ Loaded: /${command.data.name} [${category}]`);
}

// ========== EVENT HANDLER ==========
// playerEvents.js is skipped: it is a setup function (already run above), not a Discord event.
const eventsPath = path.join(__dirname, 'events');
const eventFiles = fs
  .readdirSync(eventsPath)
  .filter((f) => f.endsWith('.js') && f !== 'playerEvents.js');

for (const file of eventFiles) {
  const filePath = path.join(eventsPath, file);
  const event = require(filePath);

  if (!event.name || typeof event.execute !== 'function') {
    console.log(`[WARNING] ⚠️ Skipped ${file} — missing "name" or "execute"`);
    continue;
  }

  if (event.once) {
    client.once(event.name, (...args) => event.execute(...args, client));
  } else {
    client.on(event.name, (...args) => event.execute(...args, client));
  }
}

// ========== SAFETY NETS ==========
// Log unexpected errors instead of letting one crash take the whole bot down.
process.on('unhandledRejection', (reason) => console.error('[PROCESS] Unhandled rejection:', reason));
process.on('uncaughtException', (error) => console.error('[PROCESS] Uncaught exception:', error));

// ========== LOGIN ==========
client.login(process.env.TOKEN);