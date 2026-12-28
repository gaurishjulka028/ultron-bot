// utils/moderation.js
// Shared checks and helpers for ban / kick / mute / warn, so every moderation
// command follows the same rules and answers in the same style.

const { MessageFlags } = require('discord.js');
const { embeds, EMOJI } = require('./theme');

// Returns a message explaining why the action is not allowed, or null if it is.
// "verb" is the word used in the message: 'ban', 'kick', 'mute'...
function checkTarget(interaction, target, verb) {
  if (!target) return 'That user is not in this server.';
  if (target.id === interaction.user.id) return `You can't ${verb} yourself.`;
  if (target.id === interaction.client.user.id) return `I can't ${verb} myself.`;
  if (target.id === interaction.guild.ownerId) return `You can't ${verb} the server owner.`;

  // A moderator may only act on members whose top role is BELOW their own.
  // Without this, anyone with Ban Members could remove people above them,
  // because the bot's own role is usually the only thing checked.
  // (The server owner is exempt from this rule.)
  const isOwner = interaction.user.id === interaction.guild.ownerId;
  if (!isOwner && target.roles.highest.position >= interaction.member.roles.highest.position) {
    return `You can only ${verb} members with a lower role than yours.`;
  }
  return null;
}

// Ephemeral (only the moderator sees it) error reply.
function deny(interaction, message) {
  return interaction.reply({
    embeds: [embeds.error(`${EMOJI.error} ${message}`)],
    flags: MessageFlags.Ephemeral,
  });
}

// Discord's audit log shows the BOT as the one who acted. Putting the
// moderator's name in the reason keeps the audit log useful.
function auditReason(interaction, reason) {
  return `${interaction.user.username}: ${reason}`.slice(0, 512);
}

// 90 -> "1h 30m", 1440 -> "1d", 5 -> "5m"
function formatMinutes(totalMinutes) {
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  return [days && `${days}d`, hours && `${hours}h`, minutes && `${minutes}m`].filter(Boolean).join(' ');
}

module.exports = { checkTarget, deny, auditReason, formatMinutes };
