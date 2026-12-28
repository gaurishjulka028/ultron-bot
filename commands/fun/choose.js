// commands/fun/choose.js
const crypto = require('node:crypto');
const { SlashCommandBuilder } = require('discord.js');
const { embeds } = require('../../utils/theme');
const { E } = require('../../utils/emojis');
const { deny } = require('../../utils/moderation');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('choose')
    .setDescription("Can't decide? Let ULTRON pick")
    .addStringOption((o) => o.setName('options').setDescription('Separate choices with commas: pizza, burger, sushi').setRequired(true).setMaxLength(500)),
  async execute(interaction) {
    const options = interaction.options.getString('options', true).split(/[,|]/).map((s) => s.trim()).filter(Boolean);
    if (options.length < 2) return deny(interaction, 'Give me at least two options, separated by commas.');
    const pick = options[crypto.randomInt(options.length)];
    await interaction.reply({ embeds: [embeds.primary(`╰ Options ${options.map((o) => `\`${o}\``).join(' ')}\n╰ I choose **${pick}**`, `${E.sparkle} Decision made`)], allowedMentions: { parse: [] } });
  },
};
