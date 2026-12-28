// utils/modlog.js
// Posts a moderation action to the server's log channel (set with /setup logs).
// Does nothing if the server has not set one, and never throws, so a logging
// problem can never break the moderation command that called it.
//
// Usage inside a command, after the action succeeded:
//   const { logModAction } = require('../../utils/modlog');
//   await logModAction(interaction.guild, {
//     action: 'Ban', target: user, moderator: interaction.user, reason,
//   });

const { PermissionFlagsBits } = require('discord.js');
const { embeds } = require('./theme');
const { E } = require('./emojis');
const { getGuildSettings } = require('./db');

async function logModAction(guild, { action, target, moderator, reason, extra = [] }) {
  try {
    const { log_channel_id: channelId } = getGuildSettings(guild.id);
    if (!channelId) return false;

    const channel = guild.channels.cache.get(channelId);
    if (!channel || !channel.isTextBased()) return false;

    const needed = [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks];
    if (!channel.permissionsFor(guild.members.me)?.has(needed)) return false;

    const user = target.user ?? target; // accepts a member or a user
    const lines = [
      `╰ Member <@${user.id}> \`${user.username}\``,
      `╰ Moderator <@${moderator.id}>`,
      ...(reason ? [`╰ Reason ${reason}`] : []),
      ...extra.map((line) => `╰ ${line}`),
    ];

    const embed = embeds
      .primary(lines.join('\n'), `${E.mod} ${action}`)
      .setThumbnail(user.displayAvatarURL())
      .setFooter({ text: `User ID: ${user.id}  •  ULTRON` });

    await channel.send({ embeds: [embed], allowedMentions: { parse: [] } });
    return true;
  } catch (error) {
    console.warn(`[MODLOG] Could not log "${action}" in ${guild.id}:`, error.message);
    return false;
  }
}

module.exports = { logModAction };
