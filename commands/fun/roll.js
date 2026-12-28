// commands/fun/roll.js
const crypto = require('node:crypto');
const { SlashCommandBuilder } = require('discord.js');
const { embeds, EMOJI } = require('../../utils/theme');
const { E } = require('../../utils/emojis');
const { deny } = require('../../utils/moderation');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('roll')
    .setDescription('Roll dice, like 1d6 or 3d20')
    .addStringOption((o) => o.setName('dice').setDescription('Format NdS, for example 2d6 (default 1d6)').setMaxLength(10)),
  async execute(interaction) {
    const text = (interaction.options.getString('dice') ?? '1d6').toLowerCase().trim();
    const m = /^(\d{1,2})d(\d{1,4})$/.exec(text);
    if (!m) return deny(interaction, 'Use the format `NdS`, for example `2d6` or `1d20`.');
    const count = Number(m[1]);
    const sides = Number(m[2]);
    if (count < 1 || count > 20 || sides < 2) return deny(interaction, 'Roll 1-20 dice with at least 2 sides each.');

    const rolls = Array.from({ length: count }, () => crypto.randomInt(1, sides + 1));
    const total = rolls.reduce((a, b) => a + b, 0);
    const lines = [`╰ Dice \`${count}d${sides}\``, `╰ Rolls ${rolls.map((r) => `\`${r}\``).join(' ')}`, `╰ Total **${total}**`];
    await interaction.reply({ embeds: [embeds.primary(lines.join('\n'), `${E.fun} Dice roll`)] });
  },
};
