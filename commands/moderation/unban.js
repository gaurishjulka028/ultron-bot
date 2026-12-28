// commands/moderation/unban.js
// A banned person is no longer in the server, so you pick them from the list of
// banned users (type to search) or paste their user ID.
const { SlashCommandBuilder, PermissionFlagsBits, InteractionContextType } = require('discord.js');
const { embeds } = require('../../utils/theme');
const { E } = require('../../utils/emojis');
const { deny, auditReason } = require('../../utils/moderation');
const { logModAction } = require('../../utils/modlog');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('unban')
    .setDescription('Unban a user from the server')
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .setContexts(InteractionContextType.Guild)
    .addStringOption((option) =>
      option.setName('user').setDescription('Start typing a name, or paste a user ID').setRequired(true).setAutocomplete(true)
    )
    .addStringOption((option) =>
      option.setName('reason').setDescription('Reason for the unban').setMaxLength(400)
    ),

  // Suggests banned users as you type. Shows the 25 best matches out of the latest 1000 bans.
  async autocomplete(interaction) {
    const typed = interaction.options.getFocused().toLowerCase();
    try {
      const bans = await interaction.guild.bans.fetch({ limit: 1000 });
      const choices = [...bans.values()]
        .filter((ban) => ban.user.username.toLowerCase().includes(typed) || ban.user.id.includes(typed))
        .slice(0, 25)
        .map((ban) => ({ name: `${ban.user.username} (${ban.user.id})`.slice(0, 100), value: ban.user.id }));
      await interaction.respond(choices);
    } catch {
      await interaction.respond([]); // no permission to view bans, or nothing banned
    }
  },

  async execute(interaction) {
    const userId = interaction.options.getString('user', true).trim();
    const reason = interaction.options.getString('reason') ?? 'No reason provided';

    if (!/^\d{17,20}$/.test(userId)) return deny(interaction, 'Pick someone from the list, or paste a valid user ID.');

    const ban = await interaction.guild.bans.fetch(userId).catch(() => null);
    if (!ban) return deny(interaction, 'That user is not banned in this server.');

    await interaction.guild.members.unban(userId, auditReason(interaction, reason));

    const description =
      `╰ User <@${ban.user.id}> \`${ban.user.username}\`\n` +
      `╰ Moderator ${interaction.user}\n` +
      `╰ Reason ${reason}`;

    const embed = embeds
      .primary(description, `${E.tick} User unbanned`)
      .setThumbnail(ban.user.displayAvatarURL())
      .setFooter({ text: `User ID: ${ban.user.id}  •  ULTRON` });

    await interaction.reply({ embeds: [embed], allowedMentions: { parse: [] } });
    await logModAction(interaction.guild, { action: 'Unban', target: ban.user, moderator: interaction.user, reason });
  },
};
