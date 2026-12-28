// commands/utility/timestamp.js
const { SlashCommandBuilder } = require('discord.js');
const { embeds } = require('../../utils/theme');
const { E } = require('../../utils/emojis');
const { deny } = require('../../utils/moderation');

const FORMATS = [['t', 'Short time'], ['T', 'Long time'], ['d', 'Short date'], ['D', 'Long date'], ['f', 'Short date & time'], ['F', 'Long date & time'], ['R', 'Relative']];

function parseWhen(text) {
  const t = text.trim().toLowerCase();
  if (t === 'now') return Date.now();
  if (/^(\d+[dhms]\s*)+$/.test(t)) {
    const unit = { d: 864e5, h: 36e5, m: 6e4, s: 1e3 };
    return Date.now() + [...t.matchAll(/(\d+)([dhms])/g)].reduce((sum, [, n, u]) => sum + n * unit[u], 0);
  }
  const ms = Date.parse(text); // e.g. 2026-12-25 18:30 (read as UTC)
  return Number.isNaN(ms) ? null : ms;
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('timestamp')
    .setDescription('Make Discord timestamps that show in everyone\'s own time zone')
    .addStringOption((o) => o.setName('when').setDescription('Like 2h, 1d12h or 2026-12-25 18:30 (UTC)').setRequired(true).setMaxLength(40)),
  async execute(interaction) {
    const ms = parseWhen(interaction.options.getString('when', true));
    if (ms === null) return deny(interaction, 'Try `2h`, `1d12h`, `now` or `2026-12-25 18:30` (UTC).');
    const s = Math.floor(ms / 1000);
    const lines = FORMATS.map(([f, name]) => `╰ ${name}  <t:${s}:${f}>  \`<t:${s}:${f}>\``);
    await interaction.reply({ embeds: [embeds.primary(lines.join('\n'), `${E.duration} Timestamps`)] });
  },
};
