// commands/fun/rate.js
const crypto = require('node:crypto');
const { SlashCommandBuilder } = require('discord.js');
const { embeds } = require('../../utils/theme');
const { E } = require('../../utils/emojis');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('rate')
    .setDescription('ULTRON rates anything out of 10')
    .addStringOption((o) => o.setName('thing').setDescription('What should I rate?').setRequired(true).setMaxLength(100)),
  async execute(interaction) {
    const thing = interaction.options.getString('thing', true);
    const n = crypto.createHash('sha256').update(thing.toLowerCase().trim()).digest()[0] % 11;
    await interaction.reply({ embeds: [embeds.primary(`╰ **${thing}**\n╰ Rating **${n}/10**`, `${E.star} ULTRON rates`)], allowedMentions: { parse: [] } });
  },
};
