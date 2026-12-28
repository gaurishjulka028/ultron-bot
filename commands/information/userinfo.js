// commands/information/userinfo.js
// Works without the Server Members intent: when you pick a user in the command,
// Discord sends that member's details along with the command.
const { SlashCommandBuilder, InteractionContextType } = require('discord.js');
const { embeds } = require('../../utils/theme');
const { E } = require('../../utils/emojis');
const { SEP, tag, section, blocks } = require('../../utils/layout');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('userinfo')
    .setDescription('Show information about a member.')
    .setContexts(InteractionContextType.Guild)
    .addUserOption((option) => option.setName('user').setDescription('Who to look up (default: you)')),

  async execute(interaction) {
    const user = interaction.options.getUser('user') ?? interaction.user;
    const member = interaction.options.getMember('user') ?? (user.id === interaction.user.id ? interaction.member : null);
    const created = Math.floor(user.createdTimestamp / 1000);

    const account = section(E.info, 'Account', [
      [tag('Username', user.username + (user.bot ? ' (bot)' : '')), tag('ID', user.id)].join(SEP),
      `Created <t:${created}:D> (<t:${created}:R>)`,
    ]);

    let server = null;
    let rolesBlock = null;
    if (member) {
      const joined = Math.floor(member.joinedTimestamp / 1000);
      const roles = [...member.roles.cache.values()]
        .filter((role) => role.id !== interaction.guild.id)
        .sort((a, b) => b.position - a.position);
      const shown = roles.slice(0, 10).map((role) => `<@&${role.id}>`).join(' ');
      const extra = roles.length > 10 ? ` +${roles.length - 10} more` : '';

      server = section(E.star, 'Server', [
        `Joined <t:${joined}:D> (<t:${joined}:R>)`,
        `Highest role ${roles[0] ? `<@&${roles[0].id}>` : 'None'}`,
      ]);
      rolesBlock = section(E.diamond, `Roles (${roles.length})`, [roles.length ? shown + extra : 'None']);
    }

    const embed = embeds
      .primary(blocks(account, server, rolesBlock), member?.displayName ?? user.username)
      .setThumbnail((member ?? user).displayAvatarURL({ size: 256 }));

    await interaction.reply({ embeds: [embed], allowedMentions: { parse: [] } });
  },
};
