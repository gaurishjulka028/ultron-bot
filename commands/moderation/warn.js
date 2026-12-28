// commands/moderation/warn.js
// Replaces your in-memory warn command. Warnings are now saved in SQLite,
// per server (guild_id) AND per user, so they survive restarts and never mix
// between servers.

const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  InteractionContextType,
  MessageFlags,
} = require('discord.js');
const { embeds, EMOJI } = require('../../utils/theme');
const { addWarning } = require('../../utils/db');
const { logModAction } = require('../../utils/modlog');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('warn')
    .setDescription('Warn a member. Warnings are saved per server.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .setContexts(InteractionContextType.Guild)
    .addUserOption((option) =>
      option.setName('user').setDescription('The member to warn').setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName('reason')
        .setDescription('Why they are being warned')
        .setRequired(true)
        .setMaxLength(500)
    ),

  async execute(interaction) {
    const target = interaction.options.getMember('user');
    const reason = interaction.options.getString('reason', true);

    const deny = (message) =>
      interaction.reply({
        embeds: [embeds.error(`${EMOJI.error} ${message}`)],
        flags: MessageFlags.Ephemeral,
      });

    if (!target) return deny('That user is not in this server.');
    if (target.id === interaction.user.id) return deny("You can't warn yourself.");
    if (target.user.bot) return deny("Bots can't be warned.");
    if (target.id === interaction.guild.ownerId) return deny("You can't warn the server owner.");

    // Role hierarchy: a moderator can only warn members below their own top role
    // (the server owner is exempt from this rule).
    const isOwner = interaction.user.id === interaction.guild.ownerId;
    if (!isOwner && target.roles.highest.position >= interaction.member.roles.highest.position) {
      return deny('You can only warn members with a lower role than yours.');
    }

    const total = addWarning(interaction.guildId, target.id, interaction.user.id, reason);

    const description =
      `╰ Member ${target} \`${target.user.username}\`\n` +
      `╰ Moderator ${interaction.user}\n` +
      `╰ Total warnings \`${total}\`\n` +
      `╰ Reason ${reason}`;

    const embed = embeds
      .warning(description, `${EMOJI.warning} Member warned`)
      .setThumbnail(target.displayAvatarURL());

    await interaction.reply({ embeds: [embed], allowedMentions: { parse: [] } });

    await logModAction(interaction.guild, {
      action: 'Warn',
      target,
      moderator: interaction.user,
      reason,
      extra: [`Total warnings \`${total}\``],
    });
  },
};
