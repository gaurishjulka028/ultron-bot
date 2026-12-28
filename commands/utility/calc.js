// commands/utility/calc.js
const { SlashCommandBuilder } = require('discord.js');
const { embeds } = require('../../utils/theme');
const { E } = require('../../utils/emojis');
const { deny } = require('../../utils/moderation');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('calc')
    .setDescription('Calculate a math expression')
    .addStringOption((o) => o.setName('expression').setDescription('For example (12 + 8) * 3 / 4').setRequired(true).setMaxLength(100)),
  async execute(interaction) {
    const expression = interaction.options.getString('expression', true);
    // Only digits, operators and brackets are allowed, so nothing else can run.
    const cleaned = expression.replace(/\s+/g, '').replace(/\^/g, '**').replace(/×/g, '*').replace(/÷/g, '/');
    if (!/^[0-9+\-*/%().]+$/.test(cleaned)) return deny(interaction, 'Only numbers and `+ - * / % ^ ( )` are allowed.');
    let result;
    try { result = Function(`"use strict"; return (${cleaned});`)(); } catch { return deny(interaction, 'That expression is not valid.'); }
    if (typeof result !== 'number' || !Number.isFinite(result)) return deny(interaction, 'That does not have a valid result.');
    await interaction.reply({ embeds: [embeds.primary(`╰ Expression \`${expression}\`\n╰ Result **${+result.toPrecision(12)}**`, `${E.commands} Calculator`)], allowedMentions: { parse: [] } });
  },
};
