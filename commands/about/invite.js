// commands/about/invite.js
const { SlashCommandBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { embeds } = require('../../utils/theme');
const { E } = require('../../utils/emojis');

const SUPPORT_URL = 'https://discord.gg/cDvGwgkNdw';
// Smallest permission set ULTRON needs (instead of Administrator).
const PERMISSIONS = '1099783564294';

module.exports = {
  data: new SlashCommandBuilder().setName('invite').setDescription('Get the link to add ULTRON to your server.'),

  async execute(interaction) {
    const clientId = interaction.client.application.id;
    const inviteUrl = `https://discord.com/oauth2/authorize?client_id=${clientId}&permissions=${PERMISSIONS}&scope=bot%20applications.commands`;

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setLabel('Invite ULTRON').setEmoji(E.music).setStyle(ButtonStyle.Link).setURL(inviteUrl),
      new ButtonBuilder().setLabel('Support Server').setEmoji(E.heart).setStyle(ButtonStyle.Link).setURL(SUPPORT_URL)
    );

    await interaction.reply({
      embeds: [embeds.primary(`${E.heart} Add ULTRON to your own server, or come say hi in the support server.`, 'Invite ULTRON')],
      components: [row],
    });
  },
};
