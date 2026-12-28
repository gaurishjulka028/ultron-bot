// commands/about/support.js
const { SlashCommandBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { embeds } = require('../../utils/theme');
const { E } = require('../../utils/emojis');

const SUPPORT_URL = 'https://discord.gg/cDvGwgkNdw';

module.exports = {
  data: new SlashCommandBuilder().setName('support').setDescription('Join the ULTRON support server.'),

  async execute(interaction) {
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setLabel('Join Support Server').setEmoji(E.heart).setStyle(ButtonStyle.Link).setURL(SUPPORT_URL)
    );

    await interaction.reply({
      embeds: [embeds.primary(`${E.info} Need help, found a bug, or have an idea? Come and tell us.`, 'Support')],
      components: [row],
    });
  },
};
