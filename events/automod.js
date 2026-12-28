// events/automod.js
// Checks every new message against the server's AutoMod rules.
// Needs the Message Content intent (ENABLE_MESSAGE_CONTENT_INTENT=true in .env).
//
// Staff are never checked: anyone with Manage Messages or Administrator, any
// exempt role, and any exempt channel.

const { Events, PermissionFlagsBits } = require('discord.js');
const { embeds } = require('../utils/theme');
const { E } = require('../utils/emojis');
const { addWarning } = require('../utils/db');
const { logModAction } = require('../utils/modlog');
const automod = require('../utils/automod');

const noticeCooldown = new Map(); // "guild:user" -> time of last notice

async function handle(message, client) {
  if (!message.inGuild() || message.author.bot || message.webhookId || message.system || !message.member) return;

  const settings = automod.getSettings(message.guildId);
  if (!automod.anyEnabled(settings)) return;

  const member = message.member;
  if (member.permissions.has(PermissionFlagsBits.ManageMessages) || member.permissions.has(PermissionFlagsBits.Administrator)) return;
  if (settings.exempt_channels.includes(message.channelId) || settings.exempt_channels.includes(message.channel.parentId)) return;
  if (member.roles.cache.some((role) => settings.exempt_roles.includes(role.id))) return;

  const me = message.guild.members.me;
  if (!message.channel.permissionsFor(me)?.has(PermissionFlagsBits.ManageMessages)) return; // cannot act here

  const hit = automod.evaluate(
    {
      guildId: message.guildId,
      userId: message.author.id,
      content: message.content,
      mentionCount: new Set([...message.mentions.users.keys(), ...message.mentions.roles.keys()]).size,
    },
    settings
  );
  if (!hit) return;

  await message.delete().catch(() => {});

  let actionText = 'Message deleted';
  const reason = `AutoMod: ${hit.label}`;
  if (settings.action === 'warn') {
    addWarning(message.guildId, message.author.id, client.user.id, reason);
    actionText = 'Message deleted and warning added';
  } else if (settings.action === 'timeout' && member.moderatable) {
    await member.timeout(automod.TIMEOUT_MS, reason).catch(() => {});
    actionText = 'Message deleted and member timed out for 10 minutes';
  }

  // Short notice in the channel, at most once every 10 seconds per member.
  const key = `${message.guildId}:${message.author.id}`;
  if (Date.now() - (noticeCooldown.get(key) ?? 0) > 10_000 && message.channel.permissionsFor(me)?.has(PermissionFlagsBits.SendMessages)) {
    noticeCooldown.set(key, Date.now());
    const notice = await message.channel
      .send({
        content: `${message.author}`,
        embeds: [embeds.primary(`╰ ${hit.label} is not allowed here.\n╰ ${actionText.split(' and ')[0]}`, `${E.mod} AutoMod`)],
        allowedMentions: { users: [message.author.id] },
      })
      .catch(() => null);
    if (notice) setTimeout(() => notice.delete().catch(() => {}), 6000);
  }

  await logModAction(message.guild, {
    action: 'AutoMod',
    target: member,
    moderator: client.user,
    reason: hit.label,
    extra: [`Channel ${message.channel}`, `Action ${actionText}`],
  });
}

module.exports = {
  name: Events.MessageCreate,
  once: false,
  async execute(message, client) {
    try {
      await handle(message, client);
    } catch (error) {
      console.error('[AUTOMOD] Failed:', error);
    }
  },
};
