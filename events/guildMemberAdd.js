// events/guildMemberAdd.js
// Runs whenever someone joins a server: gives them the auto-role and posts the
// welcome message, if the server's admins set those up with /setup.
//
// REQUIRES the "Server Members" privileged intent:
//   1) Developer Portal -> your app -> Bot -> Privileged Gateway Intents -> Server Members Intent
//   2) .env -> ENABLE_MEMBERS_INTENT=true
// Without it, Discord never sends this event and nothing below runs.

const { Events } = require('discord.js');
const { getGuildSettings } = require('../utils/db');
const { buildWelcomeMessage } = require('../utils/welcome');

module.exports = {
  name: Events.GuildMemberAdd,
  once: false,
  async execute(member) {
    if (member.user.bot) return;

    const settings = getGuildSettings(member.guild.id);

    // --- Auto-role ---------------------------------------------------------
    if (settings.autorole_id) {
      const role = member.guild.roles.cache.get(settings.autorole_id);
      if (!role) {
        console.warn(`[MEMBERS] Auto-role ${settings.autorole_id} no longer exists in ${member.guild.id}`);
      } else {
        try {
          await member.roles.add(role, 'ULTRON auto-role');
        } catch (error) {
          // Usually: the bot's role was moved below the auto-role, or it lost Manage Roles.
          console.error(`[MEMBERS] Could not assign auto-role in ${member.guild.id}:`, error.message);
        }
      }
    }

    // --- Welcome message ---------------------------------------------------
    if (settings.welcome_channel_id) {
      const channel = member.guild.channels.cache.get(settings.welcome_channel_id);
      if (!channel || !channel.isTextBased()) {
        console.warn(`[MEMBERS] Welcome channel ${settings.welcome_channel_id} missing in ${member.guild.id}`);
        return;
      }
      try {
        await channel.send(buildWelcomeMessage(member, settings.welcome_message));
      } catch (error) {
        console.error(`[MEMBERS] Could not send welcome message in ${member.guild.id}:`, error.message);
      }
    }
  },
};
