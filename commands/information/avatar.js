// commands/information/avatar.js
const { SlashCommandBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { embeds } = require('../../utils/theme');
const { E } = require('../../utils/emojis');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('avatar')
    .setDescription("Show someone's avatar in full size.")
    .addUserOption((option) => option.setName('user').setDescription('Whose avatar (default: you)')),

  async execute(interaction) {
    const user = interaction.options.getUser('user') ?? interaction.user;
    const member = interaction.options.getMember('user') ?? (user.id === interaction.user.id ? interaction.member : null);

    // Use the server avatar if they have one, otherwise their normal avatar.
    const target = member ?? user;
    const animated = (member?.avatar ?? user.avatar)?.startsWith('a_');
    const url = (extension) => target.displayAvatarURL({ extension, size: 1024 });

    const links = [['PNG', 'png'], ['JPG', 'jpg'], ['WEBP', 'webp']];
    if (animated) links.push(['GIF', 'gif']);

    const row = new ActionRowBuilder().addComponents(
      links.map(([label, ext]) => new ButtonBuilder().setLabel(label).setStyle(ButtonStyle.Link).setURL(url(ext)))
    );

    const embed = embeds
      .primary(null, member?.displayName ?? user.username)
      .setImage(target.displayAvatarURL({ size: 1024 }));

    await interaction.reply({ embeds: [embed], components: [row] });
  },
};
