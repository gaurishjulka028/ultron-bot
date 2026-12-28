// commands/about/botinfo.js
const { SlashCommandBuilder, version: discordJsVersion } = require('discord.js');
const { embeds } = require('../../utils/theme');
const { E } = require('../../utils/emojis');
const { SEP, tag, section, blocks } = require('../../utils/layout');

// 93784 seconds -> "1d 2h 3m"
function formatUptime(totalSeconds) {
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  return [days && `${days}d`, (days || hours) && `${hours}h`, `${minutes}m`].filter(Boolean).join(' ');
}

module.exports = {
  data: new SlashCommandBuilder().setName('botinfo').setDescription('Show statistics about ULTRON.'),

  async execute(interaction) {
    const { client } = interaction;
    const users = client.guilds.cache.reduce((total, guild) => total + guild.memberCount, 0);
    const memory = process.memoryUsage().rss / 1024 / 1024;
    const ping = client.ws.ping >= 0 ? `${Math.round(client.ws.ping)} ms` : 'measuring...';

    const description = blocks(
      'Your multifaceted Discord companion.',
      section(E.stats, 'Overview', [
        [tag('Servers', client.guilds.cache.size.toLocaleString()), tag('Users', users.toLocaleString()), tag('Commands', client.commands.size)].join(SEP),
      ]),
      section(E.settings, 'System', [
        [tag('Uptime', formatUptime(process.uptime())), tag('Latency', ping), tag('Memory', `${memory.toFixed(0)} MB`)].join(SEP),
      ]),
      section(E.config, 'Built with', [
        [tag('discord.js', discordJsVersion), tag('Node', process.versions.node)].join(SEP),
      ])
    );

    const embed = embeds.primary(description, 'ULTRON').setThumbnail(client.user.displayAvatarURL({ size: 256 }));
    await interaction.reply({ embeds: [embed] });
  },
};
