// commands/moderation/kick.js
const { SlashCommandBuilder, PermissionFlagsBits, InteractionContextType } = require('discord.js');
const { embeds } = require('../../utils/theme');
const { E } = require('../../utils/emojis');
const { checkTarget, deny, auditReason } = require('../../utils/moderation');
const { logModAction } = require('../../utils/modlog');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('kick')
    .setDescription('Kick a member from the server')
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers)
    .setContexts(InteractionContextType.Guild)
    .addUserOption((option) => option.setName('target').setDescription('The member to kick').setRequired(true))
    .addStringOption((option) =>
      option.setName('reason').setDescription('Reason for the kick').setMaxLength(400)
    ),

  async execute(interaction) {
    const target = interaction.options.getMember('target');
    const reason = interaction.options.getString('reason') ?? 'No reason provided';

    const problem = checkTarget(interaction, target, 'kick');
    if (problem) return deny(interaction, problem);

    if (!target.kickable) return deny(interaction, 'I cannot kick this member. Their role is higher than mine.');

    await target.kick(auditReason(interaction, reason));

    const description =
      `╰ Member ${target} \`${target.user.username}\`\n` +
      `╰ Moderator ${interaction.user}\n` +
      `╰ Reason ${reason}`;

    const embed = embeds
      .primary(description, `${E.exit} Member kicked`)
      .setThumbnail(target.displayAvatarURL())
      .setFooter({ text: `User ID: ${target.id}  •  ULTRON` });

    await interaction.reply({ embeds: [embed], allowedMentions: { parse: [] } });
    await logModAction(interaction.guild, { action: 'Kick', target, moderator: interaction.user, reason });
  },
};
