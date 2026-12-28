// commands/moderation/ban.js
const { SlashCommandBuilder, PermissionFlagsBits, InteractionContextType } = require('discord.js');
const { embeds } = require('../../utils/theme');
const { E } = require('../../utils/emojis');
const { checkTarget, deny, auditReason } = require('../../utils/moderation');
const { logModAction } = require('../../utils/modlog');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ban')
    .setDescription('Ban a member from the server')
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .setContexts(InteractionContextType.Guild)
    .addUserOption((option) => option.setName('target').setDescription('The member to ban').setRequired(true))
    .addStringOption((option) =>
      option.setName('reason').setDescription('Reason for the ban').setMaxLength(400)
    ),

  async execute(interaction) {
    const target = interaction.options.getMember('target');
    const reason = interaction.options.getString('reason') ?? 'No reason provided';

    const problem = checkTarget(interaction, target, 'ban');
    if (problem) return deny(interaction, problem);

    // Bot-side check: ULTRON's own role must be above the target's.
    if (!target.bannable) return deny(interaction, 'I cannot ban this member. Their role is higher than mine.');

    await target.ban({ reason: auditReason(interaction, reason) });

    const description =
      `╰ Member ${target} \`${target.user.username}\`\n` +
      `╰ Moderator ${interaction.user}\n` +
      `╰ Reason ${reason}`;

    const embed = embeds
      .primary(description, `${E.ban} Member banned`)
      .setThumbnail(target.displayAvatarURL())
      .setFooter({ text: `User ID: ${target.id}  •  ULTRON` });

    await interaction.reply({ embeds: [embed], allowedMentions: { parse: [] } });
    await logModAction(interaction.guild, { action: 'Ban', target, moderator: interaction.user, reason });
  },
};
