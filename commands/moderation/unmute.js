// commands/moderation/unmute.js
const { SlashCommandBuilder, PermissionFlagsBits, InteractionContextType } = require('discord.js');
const { embeds } = require('../../utils/theme');
const { E } = require('../../utils/emojis');
const { checkTarget, deny, auditReason } = require('../../utils/moderation');
const { logModAction } = require('../../utils/modlog');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('unmute')
    .setDescription('Remove a timeout (mute) from a member')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .setContexts(InteractionContextType.Guild)
    .addUserOption((option) => option.setName('target').setDescription('The member to unmute').setRequired(true))
    .addStringOption((option) =>
      option.setName('reason').setDescription('Reason for removing the mute').setMaxLength(400)
    ),

  async execute(interaction) {
    const target = interaction.options.getMember('target');
    const reason = interaction.options.getString('reason') ?? 'No reason provided';

    const problem = checkTarget(interaction, target, 'unmute');
    if (problem) return deny(interaction, problem);

    if (!target.isCommunicationDisabled()) return deny(interaction, `${target} is not muted.`);
    if (!target.moderatable) return deny(interaction, 'I cannot change this member. Their role is higher than mine.');

    await target.timeout(null, auditReason(interaction, reason)); // null removes the timeout

    const description =
      `╰ Member ${target} \`${target.user.username}\`\n` +
      `╰ Moderator ${interaction.user}\n` +
      `╰ Reason ${reason}`;

    const embed = embeds
      .primary(description, `${E.tick} Member unmuted`)
      .setThumbnail(target.displayAvatarURL())
      .setFooter({ text: `User ID: ${target.id}  •  ULTRON` });

    await interaction.reply({ embeds: [embed], allowedMentions: { parse: [] } });
    await logModAction(interaction.guild, { action: 'Unmute', target, moderator: interaction.user, reason });
  },
};
