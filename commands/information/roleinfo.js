// commands/information/roleinfo.js
const { SlashCommandBuilder, InteractionContextType, PermissionFlagsBits } = require('discord.js');
const { embeds } = require('../../utils/theme');
const { E } = require('../../utils/emojis');
const { SEP, tag, section, blocks } = require('../../utils/layout');

// Only list the permissions people actually care about.
const NOTABLE = {
  Administrator: 'Administrator',
  ManageGuild: 'Manage Server',
  ManageRoles: 'Manage Roles',
  ManageChannels: 'Manage Channels',
  KickMembers: 'Kick Members',
  BanMembers: 'Ban Members',
  ModerateMembers: 'Timeout Members',
  ManageMessages: 'Manage Messages',
  MentionEveryone: 'Mention Everyone',
};

const yesNo = (value) => (value ? 'Yes' : 'No');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('roleinfo')
    .setDescription('Show information about a role.')
    .setContexts(InteractionContextType.Guild)
    .addRoleOption((option) => option.setName('role').setDescription('The role to look up').setRequired(true)),

  async execute(interaction) {
    const role = interaction.options.getRole('role', true);
    const created = Math.floor(role.createdTimestamp / 1000);

    const perms = Object.keys(NOTABLE)
      .filter((key) => role.permissions.has(PermissionFlagsBits[key]))
      .map((key) => NOTABLE[key]);

    const description = blocks(
      role.managed ? 'Managed by a bot or integration.' : null,
      section(E.info, 'Details', [
        [tag('ID', role.id), tag('Colour', role.hexColor)].join(SEP),
        [tag('Position', role.position), `Created <t:${created}:D>`].join(SEP),
      ]),
      section(E.settings, 'Settings', [
        [tag('Shown separately', yesNo(role.hoist)), tag('Mentionable', yesNo(role.mentionable))].join(SEP),
      ]),
      section(E.mod, 'Key permissions', [perms.length ? perms.join(', ') : 'None of the key ones'])
    );

    const embed = embeds.primary(description, role.name).setColor(role.color || 0x00ffff); // the role's own colour if it has one
    await interaction.reply({ embeds: [embed], allowedMentions: { parse: [] } });
  },
};
