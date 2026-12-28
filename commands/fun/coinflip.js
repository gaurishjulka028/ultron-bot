// commands/fun/coinflip.js
const { SlashCommandBuilder } = require('discord.js');
const { embeds } = require('../../utils/theme');
const { E } = require('../../utils/emojis');

module.exports = {
  data: new SlashCommandBuilder().setName('coinflip').setDescription('Flip a coin'),
  async execute(interaction) {
    const side = Math.random() < 0.5 ? 'Heads' : 'Tails';
    await interaction.reply({ embeds: [embeds.primary(`╰ The coin landed on **${side}**`, `${E.sparkle} Coin flip`)] });
  },
};
