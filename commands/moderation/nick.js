// commands/moderation/nick.js
const { SlashCommandBuilder, PermissionFlagsBits, InteractionContextType } = require('discord.js');
const { embeds } = require('../../utils/theme');
const { E } = require('../../utils/emojis');
const { checkTarget, deny, auditReason } = require('../../utils/moderation');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('nick')
    .setDescription("Change or reset a member's nickname")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageNicknames)
    .setContexts(InteractionContextType.Guild)
    .addUserOption((o) => o.setName('target').setDescription('The member').setRequired(true))
    .addStringOption((o) => o.setName('nickname').setDescription('New nickname (leave empty to reset)').setMaxLength(32)),

  async execute(interaction) {
    const target = interaction.options.getMember('target');
    const nickname = interaction.options.getString('nickname');
    const problem = target && target.id === interaction.user.id ? null : checkTarget(interaction, target, 'rename');
    if (problem) return deny(interaction, problem);
    if (!target.manageable) return deny(interaction, 'I cannot rename this member. Their role is higher than mine.');

    const before = target.displayName;
    await target.setNickname(nickname, auditReason(interaction, 'nickname change'));
    const embed = embeds
      .primary(`╰ Member ${target}\n╰ Before \`${before}\`\n╰ After \`${nickname ?? 'Reset to username'}\``, `${E.tick} Nickname updated`)
      .setThumbnail(target.displayAvatarURL());
    await interaction.reply({ embeds: [embed], allowedMentions: { parse: [] } });
  },
};
