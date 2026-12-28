// commands/moderation/mute.js
// Uses Discord's built-in timeout, so the member can't talk, react or join voice.
const { SlashCommandBuilder, PermissionFlagsBits, InteractionContextType } = require('discord.js');
const { embeds } = require('../../utils/theme');
const { E } = require('../../utils/emojis');
const { checkTarget, deny, auditReason, formatMinutes } = require('../../utils/moderation');
const { logModAction } = require('../../utils/modlog');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('mute')
    .setDescription('Timeout (mute) a member')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .setContexts(InteractionContextType.Guild)
    .addUserOption((option) => option.setName('target').setDescription('The member to mute').setRequired(true))
    .addIntegerOption((option) =>
      option
        .setName('duration')
        .setDescription('Mute duration in minutes (max 28 days)')
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(40320) // 28 days, Discord's limit
    )
    .addStringOption((option) =>
      option.setName('reason').setDescription('Reason for the mute').setMaxLength(400)
    ),

  async execute(interaction) {
    const target = interaction.options.getMember('target');
    const minutes = interaction.options.getInteger('duration', true);
    const reason = interaction.options.getString('reason') ?? 'No reason provided';

    const problem = checkTarget(interaction, target, 'mute');
    if (problem) return deny(interaction, problem);

    // moderatable is false for server owners, admins, and members above the bot.
    if (!target.moderatable) return deny(interaction, 'I cannot mute this member. They are an admin or their role is higher than mine.');

    const durationMs = minutes * 60 * 1000;
    await target.timeout(durationMs, auditReason(interaction, reason));

    const endsAt = Math.floor((Date.now() + durationMs) / 1000);
    const description =
      `╰ Member ${target} \`${target.user.username}\`\n` +
      `╰ Moderator ${interaction.user}\n` +
      `╰ Duration \`${formatMinutes(minutes)}\`  •  Ends <t:${endsAt}:R>\n` +
      `╰ Reason ${reason}`;

    const embed = embeds
      .primary(description, `${E.muted} Member muted`)
      .setThumbnail(target.displayAvatarURL())
      .setFooter({ text: `User ID: ${target.id}  •  ULTRON` });

    await interaction.reply({ embeds: [embed], allowedMentions: { parse: [] } });
    await logModAction(interaction.guild, {
      action: 'Mute',
      target,
      moderator: interaction.user,
      reason,
      extra: [`Duration \`${formatMinutes(minutes)}\``],
    });
  },
};
