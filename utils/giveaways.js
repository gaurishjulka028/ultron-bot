// utils/giveaways.js
// Everything giveaways need: database tables, the look of the message, picking
// winners fairly, ending on time, and handling the Enter / Leave buttons.
//
// How it fits together:
//   * Each giveaway is a row in `giveaways`; each person who entered is a row in
//     `giveaway_entries`. Both live in SQLite, so a restart loses nothing.
//   * A timer checks every 10 seconds for giveaways whose time is up and ends
//     them. On start-up it also catches any that ended while the bot was offline.
//   * The Enter button carries the giveaway's id in its customId
//     ("giveaway:enter:12"), which is how a click is matched to a giveaway.

const crypto = require('node:crypto');
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } = require('discord.js');
const { db } = require('./db');
const { embeds, EMOJI } = require('./theme');
const { E } = require('./emojis');

// ---------------------------------------------------------------- database
db.exec(`
  CREATE TABLE IF NOT EXISTS giveaways (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    guild_id         TEXT    NOT NULL,
    channel_id       TEXT    NOT NULL,
    message_id       TEXT,
    host_id          TEXT    NOT NULL,
    prize            TEXT    NOT NULL,
    winner_count     INTEGER NOT NULL,
    required_role_id TEXT,
    ends_at          INTEGER NOT NULL,
    ended            INTEGER NOT NULL DEFAULT 0,
    winner_ids       TEXT    NOT NULL DEFAULT '[]',
    drawn_ids        TEXT    NOT NULL DEFAULT '[]'
  );
  CREATE INDEX IF NOT EXISTS idx_giveaways_guild ON giveaways (guild_id);
  CREATE INDEX IF NOT EXISTS idx_giveaways_due ON giveaways (ended, ends_at);

  CREATE TABLE IF NOT EXISTS giveaway_entries (
    giveaway_id INTEGER NOT NULL,
    user_id     TEXT    NOT NULL,
    PRIMARY KEY (giveaway_id, user_id)
  );
`);

const q = {
  insert: db.prepare(
    'INSERT INTO giveaways (guild_id, channel_id, host_id, prize, winner_count, required_role_id, ends_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ),
  setMessage: db.prepare('UPDATE giveaways SET message_id = ? WHERE id = ?'),
  get: db.prepare('SELECT * FROM giveaways WHERE id = ?'),
  listGuild: db.prepare('SELECT * FROM giveaways WHERE guild_id = ? ORDER BY ended ASC, ends_at ASC LIMIT 100'),
  activeCount: db.prepare('SELECT COUNT(*) AS n FROM giveaways WHERE guild_id = ? AND ended = 0'),
  due: db.prepare('SELECT id FROM giveaways WHERE ended = 0 AND ends_at <= ?'),
  // "AND ended = 0" makes ending atomic: if a button click and the timer both
  // try to end the same giveaway, only one of them gets changes = 1.
  markEnded: db.prepare('UPDATE giveaways SET ended = 1, winner_ids = ?, drawn_ids = ? WHERE id = ? AND ended = 0'),
  setDraw: db.prepare('UPDATE giveaways SET winner_ids = ?, drawn_ids = ? WHERE id = ?'),
  remove: db.prepare('DELETE FROM giveaways WHERE id = ?'),
  removeEntries: db.prepare('DELETE FROM giveaway_entries WHERE giveaway_id = ?'),
  addEntry: db.prepare('INSERT OR IGNORE INTO giveaway_entries (giveaway_id, user_id) VALUES (?, ?)'),
  removeEntry: db.prepare('DELETE FROM giveaway_entries WHERE giveaway_id = ? AND user_id = ?'),
  hasEntry: db.prepare('SELECT 1 FROM giveaway_entries WHERE giveaway_id = ? AND user_id = ?'),
  countEntries: db.prepare('SELECT COUNT(*) AS n FROM giveaway_entries WHERE giveaway_id = ?'),
  entries: db.prepare('SELECT user_id FROM giveaway_entries WHERE giveaway_id = ?'),
};

const deleteGiveawayRows = db.transaction((id) => {
  q.removeEntries.run(id);
  q.remove.run(id);
});

const MAX_ACTIVE_PER_SERVER = 20;
const MIN_DURATION_MS = 60 * 1000;
const MAX_DURATION_MS = 30 * 24 * 60 * 60 * 1000;

// ----------------------------------------------------------------- helpers
// "1h30m" -> 5400000, "2d" -> 172800000, "45m" -> 2700000. Returns null if unreadable.
function parseDuration(text) {
  const units = { d: 86400000, h: 3600000, m: 60000, s: 1000 };
  const cleaned = String(text).toLowerCase().replace(/\s+/g, '');
  if (!/^(\d+[dhms])+$/.test(cleaned)) return null;

  let total = 0;
  for (const [, amount, unit] of cleaned.matchAll(/(\d+)([dhms])/g)) total += Number(amount) * units[unit];
  return total;
}

// Fair shuffle using the operating system's secure random numbers.
function pickWinners(pool, count) {
  const list = [...pool];
  for (let i = list.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list.slice(0, count);
}

const parseIds = (text) => {
  try { return JSON.parse(text); } catch { return []; }
};
const jumpUrl = (g) => `https://discord.com/channels/${g.guild_id}/${g.channel_id}/${g.message_id}`;

// ----------------------------------------------------------- how it looks
// Looks up the server icon and host avatar so the message feels personal.
// Falls back to nothing if they are not cached; the message still works.
function lookLike(client, g) {
  const guild = client?.guilds?.cache?.get(g.guild_id);
  const host = client?.users?.cache?.get(g.host_id);
  return {
    icon: guild?.iconURL?.({ size: 256 }) ?? null,
    hostName: host?.username ?? 'the host',
    hostAvatar: host?.displayAvatarURL?.({ size: 64 }) ?? null,
  };
}

function buildMessage(g, look = {}) {
  const entries = q.countEntries.get(g.id).n;
  const endsAt = Math.floor(g.ends_at / 1000);
  const footer = (text) => ({ text, ...(look.hostAvatar ? { iconURL: look.hostAvatar } : {}) });

  if (!g.ended) {
    const embed = embeds
      .primary(
        `${E.bombtada} Press **Enter giveaway** below for your chance to win!\n\u200b`,
        `${E.giveaways}  ${g.prize}`
      )
      .addFields(
        { name: `${E.duration} Ends`, value: `<t:${endsAt}:R>\n<t:${endsAt}:f>`, inline: true },
        { name: `${E.winner} Winners`, value: `\`${g.winner_count}\``, inline: true },
        { name: `${E.party} Entries`, value: `\`${entries}\``, inline: true },
        { name: `${E.gift} Hosted by`, value: `<@${g.host_id}>`, inline: true },
        ...(g.required_role_id ? [{ name: `${E.lightning} Requires`, value: `<@&${g.required_role_id}>`, inline: true }] : [])
      )
      .setFooter(footer(`Giveaway #${g.id}  •  Good luck!`));
    if (look.icon) embed.setThumbnail(look.icon);

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`giveaway:enter:${g.id}`)
        .setLabel('Enter giveaway')
        .setEmoji(E.bombtada)
        .setStyle(ButtonStyle.Primary)
    );
    return { content: `${E.bombtada}  **G I V E A W A Y**  ${E.bombtada}`, embeds: [embed], components: [row] };
  }

  const winners = parseIds(g.winner_ids);
  const embed = embeds
    .primary(
      winners.length
        ? `${E.tada} Congratulations to ${winners.length === 1 ? 'our winner' : 'our winners'}!\n\n${winners.map((id) => `${E.winner} <@${id}>`).join('\n')}\n\u200b`
        : `${E.info} Nobody entered, so there is no winner this time.\n\u200b`,
      `${E.giveaways}  ${g.prize}`
    )
    .addFields(
      { name: `${E.party} Entries`, value: `\`${entries}\``, inline: true },
      { name: `${E.gift} Hosted by`, value: `<@${g.host_id}>`, inline: true },
      { name: `${E.duration} Ended`, value: `<t:${endsAt}:R>`, inline: true }
    )
    .setFooter(footer(`Giveaway #${g.id}  •  Ended`));
  if (look.icon) embed.setThumbnail(look.icon);

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`giveaway:ended:${g.id}`).setLabel('Giveaway ended').setEmoji(E.winner).setStyle(ButtonStyle.Secondary).setDisabled(true)
  );
  return { content: `${E.winner}  **G I V E A W A Y   E N D E D**  ${E.winner}`, embeds: [embed], components: [row] };
}

// Re-draws the giveaway message (new entry count, or the ended look).
async function refreshMessage(client, g) {
  try {
    const channel = await client.channels.fetch(g.channel_id);
    const message = await channel.messages.fetch(g.message_id);
    await message.edit(buildMessage(g, lookLike(client, g)));
  } catch (error) {
    console.warn(`[GIVEAWAY] Could not update message for #${g.id}: ${error.message}`);
  }
}

// Entry counts change a lot when many people click at once. Editing the message
// on every click would hit Discord's rate limits, so refresh at most every 3 seconds.
const refreshTimers = new Map();
function scheduleRefresh(client, id) {
  if (refreshTimers.has(id)) return;
  refreshTimers.set(
    id,
    setTimeout(async () => {
      refreshTimers.delete(id);
      const g = q.get.get(id);
      if (g && !g.ended) await refreshMessage(client, g);
    }, 3000)
  );
}

async function announce(client, g, winners, { reroll = false } = {}) {
  try {
    const channel = await client.channels.fetch(g.channel_id);
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setLabel('View giveaway').setStyle(ButtonStyle.Link).setURL(jumpUrl(g))
    );

    const content = winners.length
      ? `${E.bombtada} ${reroll ? 'New winner' : 'Congratulations'}${winners.length > 1 && reroll ? 's' : ''}: ${winners.map((id) => `<@${id}>`).join(' ')}! You won **${g.prize}** ${E.tada}`
      : `${E.info} Nobody won **${g.prize}**, because there were no valid entries.`;

    await channel.send({ content, components: [row], allowedMentions: { users: winners } });
  } catch (error) {
    console.warn(`[GIVEAWAY] Could not announce winners for #${g.id}: ${error.message}`);
  }
}

// ---------------------------------------------------------------- lifecycle
function createGiveaway({ guildId, channelId, hostId, prize, winnerCount, requiredRoleId, durationMs }) {
  const result = q.insert.run(guildId, channelId, hostId, prize, winnerCount, requiredRoleId ?? null, Date.now() + durationMs);
  return q.get.get(result.lastInsertRowid);
}

const setMessageId = (id, messageId) => q.setMessage.run(messageId, id);
const getGiveaway = (id) => q.get.get(id);
const listGiveaways = (guildId) => q.listGuild.all(guildId);
const activeCount = (guildId) => q.activeCount.get(guildId).n;
const deleteGiveaway = (id) => deleteGiveawayRows(id);

// Ends a giveaway, edits its message and announces the winners.
// Returns null if it was already ended (or does not exist).
async function endGiveaway(client, id) {
  const g = q.get.get(id);
  if (!g || g.ended) return null;

  const winners = pickWinners(q.entries.all(id).map((r) => r.user_id), g.winner_count);
  const json = JSON.stringify(winners);
  if (q.markEnded.run(json, json, id).changes === 0) return null; // someone else ended it first

  const ended = q.get.get(id);
  await refreshMessage(client, ended);
  await announce(client, ended, winners);
  return { giveaway: ended, winners };
}

// Draws new winner(s) from the people who entered, never repeating anyone
// already drawn. Returns null if the giveaway is not ended yet.
async function rerollGiveaway(client, id, count) {
  const g = q.get.get(id);
  if (!g || !g.ended) return null;

  const drawn = parseIds(g.drawn_ids);
  const pool = q.entries.all(id).map((r) => r.user_id).filter((userId) => !drawn.includes(userId));
  const winners = pickWinners(pool, count);
  if (winners.length === 0) return { giveaway: g, winners };

  q.setDraw.run(JSON.stringify(winners), JSON.stringify([...drawn, ...winners]), id);
  const updated = q.get.get(id);
  await refreshMessage(client, updated);
  await announce(client, updated, winners, { reroll: true });
  return { giveaway: updated, winners };
}

let schedulerRunning = false;
function startScheduler(client) {
  const tick = async () => {
    if (schedulerRunning) return; // never overlap two checks
    schedulerRunning = true;
    try {
      for (const { id } of q.due.all(Date.now())) {
        try {
          await endGiveaway(client, id);
        } catch (error) {
          console.error(`[GIVEAWAY] Failed to end #${id}:`, error);
        }
      }
    } finally {
      schedulerRunning = false;
    }
  };
  tick(); // catches giveaways that ended while the bot was offline
  setInterval(tick, 10_000);
}

// ------------------------------------------------------------------ buttons
const reply = (interaction, embed, extra = {}) =>
  interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral, ...extra });

async function handleButton(interaction, client) {
  const [, action, idText] = interaction.customId.split(':');
  const g = q.get.get(Number(idText));

  if (!g || g.guild_id !== interaction.guildId) {
    return reply(interaction, embeds.error(`${EMOJI.error} This giveaway no longer exists.`));
  }
  if (g.ended || g.ends_at <= Date.now()) {
    return reply(interaction, embeds.error(`${EMOJI.error} This giveaway has already ended.`));
  }

  if (action === 'enter') {
    if (g.required_role_id) {
      const roles = interaction.member.roles;
      const hasRole = roles.cache ? roles.cache.has(g.required_role_id) : roles.includes(g.required_role_id);
      if (!hasRole) {
        return reply(interaction, embeds.error(`${EMOJI.error} You need the <@&${g.required_role_id}> role to enter this giveaway.`), {
          allowedMentions: { parse: [] },
        });
      }
    }

    if (q.hasEntry.get(g.id, interaction.user.id)) {
      const leave = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`giveaway:leave:${g.id}`).setLabel('Leave giveaway').setStyle(ButtonStyle.Secondary)
      );
      return reply(interaction, embeds.primary(`${EMOJI.info} You are already entered in **${g.prize}**.`), { components: [leave] });
    }

    q.addEntry.run(g.id, interaction.user.id);
    scheduleRefresh(client, g.id);
    return reply(interaction, embeds.success(`${EMOJI.success} You are in! Good luck winning **${g.prize}**.`));
  }

  if (action === 'leave') {
    q.removeEntry.run(g.id, interaction.user.id);
    scheduleRefresh(client, g.id);
    return interaction.update({ embeds: [embeds.primary(`${EMOJI.info} You left the giveaway.`)], components: [] });
  }
}

// -------------------------------------------------------------- suggestions
// Powers the "start typing" list on /giveaway end, reroll and cancel.
function suggestions(guildId, typed, filter) {
  return listGiveaways(guildId)
    .filter(filter)
    .map((g) => ({ name: `#${g.id}  •  ${g.prize}`.slice(0, 100), value: g.id }))
    .filter((choice) => choice.name.toLowerCase().includes(typed.toLowerCase()))
    .slice(0, 25);
}

module.exports = {
  MAX_ACTIVE_PER_SERVER,
  MIN_DURATION_MS,
  MAX_DURATION_MS,
  parseDuration,
  pickWinners,
  buildMessage,
  lookLike,
  jumpUrl,
  createGiveaway,
  setMessageId,
  getGiveaway,
  listGiveaways,
  activeCount,
  deleteGiveaway,
  endGiveaway,
  rerollGiveaway,
  startScheduler,
  handleButton,
  suggestions,
  countEntries: (id) => q.countEntries.get(id).n,
};
