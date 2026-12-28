// commands/moderation/warnings.js
// Lists a member's saved warnings in this server (newest first, up to 10 shown).

const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  InteractionContextType,
  MessageFlags,
} = require('discord.js');
const { embeds, EMOJI } = require('../../utils/theme');
const { getWarnings } = require('../../utils/db');

const MAX_SHOWN = 10;

module.exports = {
  data: new SlashCommandBuilder()
    .setName('warnings')
    .setDescription("View a member's warnings in this server.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .setContexts(InteractionContextType.Guild)
    .addUserOption((option) =>
      option.setName('user').setDescription('The member to look up').setRequired(true)
    ),

  async execute(interaction) {
    const user = interaction.options.getUser('user', true);
    const rows = getWarnings(interaction.guildId, user.id);

    if (rows.length === 0) {
      return interaction.reply({
        embeds: [embeds.success(`${EMOJI.success} ${user} has no warnings in this server.`)],
        flags: MessageFlags.Ephemeral,
      });
    }

    const lines = rows.slice(0, MAX_SHOWN).map((row) => {
      const when = `<t:${Math.floor(row.created_at / 1000)}:R>`;
      return `**#${row.id}** • ${when} • by <@${row.moderator_id}>\n╰ ${row.reason}`;
    });

    const embed = embeds
      .warning(lines.join('\n\n'), `Warnings for ${user.username}`)
      .setThumbnail(user.displayAvatarURL());

    if (rows.length > MAX_SHOWN) {
      embed.addFields({ name: '​', value: `Showing the latest ${MAX_SHOWN} of ${rows.length}.` });
    }

    await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  },
};
