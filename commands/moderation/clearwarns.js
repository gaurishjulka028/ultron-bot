// commands/moderation/clearwarns.js
// Deletes all of a member's warnings in this server.

const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  InteractionContextType,
} = require('discord.js');
const { embeds, EMOJI } = require('../../utils/theme');
const { clearWarnings } = require('../../utils/db');
const { logModAction } = require('../../utils/modlog');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('clearwarns')
    .setDescription("Clear all of a member's warnings in this server.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .setContexts(InteractionContextType.Guild)
    .addUserOption((option) =>
      option.setName('user').setDescription('The member to clear').setRequired(true)
    ),

  async execute(interaction) {
    const user = interaction.options.getUser('user', true);
    const removed = clearWarnings(interaction.guildId, user.id);

    const description =
      removed === 0
        ? `${EMOJI.info} ${user} had no warnings to clear.`
        : `${EMOJI.success} Cleared **${removed}** warning${removed === 1 ? '' : 's'} for ${user}.`;

    await interaction.reply({ embeds: [embeds.success(description)], allowedMentions: { parse: [] } });

    if (removed > 0) {
      await logModAction(interaction.guild, {
        action: 'Warnings cleared',
        target: user,
        moderator: interaction.user,
        extra: [`Removed \`${removed}\` warning${removed === 1 ? '' : 's'}`],
      });
    }
  },
};
