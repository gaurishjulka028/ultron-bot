// commands/fun/ship.js
const crypto = require('node:crypto');
const { SlashCommandBuilder } = require('discord.js');
const { embeds } = require('../../utils/theme');
const { E } = require('../../utils/emojis');

// Same two people always get the same score (hash of both ids).
const score = (a, b) => crypto.createHash('sha256').update([a, b].sort().join(':')).digest().readUInt16BE(0) % 101;
const bar = (n) => '▰'.repeat(Math.round(n / 10)) + '▱'.repeat(10 - Math.round(n / 10));
const verdict = (n) => (n >= 90 ? 'Soulmates' : n >= 70 ? 'Great match' : n >= 50 ? 'Not bad at all' : n >= 30 ? 'Needs some work' : 'Maybe just friends');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ship')
    .setDescription('Check how well two people match')
    .addUserOption((o) => o.setName('first').setDescription('First person').setRequired(true))
    .addUserOption((o) => o.setName('second').setDescription('Second person (default: you)')),
  async execute(interaction) {
    const a = interaction.options.getUser('first', true);
    const b = interaction.options.getUser('second') ?? interaction.user;
    const n = score(a.id, b.id);
    await interaction.reply({
      embeds: [embeds.primary(`${a} ${E.heart} ${b}\n\n╰ \`${bar(n)}\` **${n}%**\n╰ ${verdict(n)}`, `${E.heart} Love calculator`)],
      allowedMentions: { parse: [] },
    });
  },
};
