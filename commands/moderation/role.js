// commands/moderation/role.js
const { SlashCommandBuilder, PermissionFlagsBits, InteractionContextType } = require('discord.js');
const { embeds } = require('../../utils/theme');
const { E } = require('../../utils/emojis');
const { deny, auditReason } = require('../../utils/moderation');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('role')
    .setDescription('Add or remove a role from a member')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .setContexts(InteractionContextType.Guild)
    .addSubcommand((s) => s.setName('add').setDescription('Give a member a role')
      .addUserOption((o) => o.setName('target').setDescription('The member').setRequired(true))
      .addRoleOption((o) => o.setName('role').setDescription('The role').setRequired(true)))
    .addSubcommand((s) => s.setName('remove').setDescription('Take a role from a member')
      .addUserOption((o) => o.setName('target').setDescription('The member').setRequired(true))
      .addRoleOption((o) => o.setName('role').setDescription('The role').setRequired(true))),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const target = interaction.options.getMember('target');
    const role = interaction.options.getRole('role', true);
    if (!target) return deny(interaction, 'That user is not in this server.');
    if (role.managed || role.id === interaction.guild.id) return deny(interaction, 'That role cannot be given or removed manually.');
    if (!role.editable) return deny(interaction, 'That role is higher than my highest role.');

    const isOwner = interaction.user.id === interaction.guild.ownerId;
    if (!isOwner && role.position >= interaction.member.roles.highest.position) return deny(interaction, 'You can only manage roles below your own highest role.');
    if (!isOwner && target.id !== interaction.user.id && target.roles.highest.position >= interaction.member.roles.highest.position) {
      return deny(interaction, 'You can only change roles of members below you.');
    }

    const has = target.roles.cache.has(role.id);
    if (sub === 'add' && has) return deny(interaction, `${target} already has ${role}.`);
    if (sub === 'remove' && !has) return deny(interaction, `${target} does not have ${role}.`);

    const reason = auditReason(interaction, `role ${sub}`);
    if (sub === 'add') await target.roles.add(role, reason); else await target.roles.remove(role, reason);

    const embed = embeds
      .primary(`╰ Member ${target}\n╰ Role ${role}\n╰ Moderator ${interaction.user}`, `${E.tick} Role ${sub === 'add' ? 'added' : 'removed'}`)
      .setThumbnail(target.displayAvatarURL());
    await interaction.reply({ embeds: [embed], allowedMentions: { parse: [] } });
  },
};
