// commands/fun/rps.js
const { SlashCommandBuilder } = require('discord.js');
const { embeds } = require('../../utils/theme');
const { E } = require('../../utils/emojis');

const BEATS = { rock: 'scissors', paper: 'rock', scissors: 'paper' };

module.exports = {
  data: new SlashCommandBuilder()
    .setName('rps')
    .setDescription('Play rock, paper, scissors against ULTRON')
    .addStringOption((o) => o.setName('choice').setDescription('Your move').setRequired(true)
      .addChoices({ name: 'Rock', value: 'rock' }, { name: 'Paper', value: 'paper' }, { name: 'Scissors', value: 'scissors' })),
  async execute(interaction) {
    const you = interaction.options.getString('choice', true);
    const bot = Object.keys(BEATS)[Math.floor(Math.random() * 3)];
    const result = you === bot ? `${E.info} It's a draw` : BEATS[you] === bot ? `${E.winner} You win` : `${E.ban ?? E.cross} ULTRON wins`;
    await interaction.reply({ embeds: [embeds.primary(`╰ You \`${you}\`  •  ULTRON \`${bot}\`\n╰ ${result}`, `${E.fun} Rock paper scissors`)] });
  },
};
