// commands/about/ping.js
// Shows how fast ULTRON responds, with a status line that reacts to the speed.
const { SlashCommandBuilder } = require('discord.js');
const { embeds } = require('../../utils/theme');
const { E } = require('../../utils/emojis');
const { tag } = require('../../utils/layout');

// 93784 seconds -> "1d 2h 3m"
function formatUptime(totalSeconds) {
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  return [days && `${days}d`, (days || hours) && `${hours}h`, `${minutes}m`].filter(Boolean).join(' ');
}

// Picks the status line from the slowest of the two measurements.
function statusFor(ms) {
  if (ms < 400) return `${E.online} **Running smoothly**`;
  if (ms < 1000) return `${E.warning} **A little slow right now**`;
  return `${E.cross} **Struggling, please try again soon**`;
}

module.exports = {
  data: new SlashCommandBuilder().setName('ping').setDescription("Check ULTRON's response time."),

  async execute(interaction) {
    // First reply is only used to measure how long Discord takes to deliver it.
    const sent = await interaction.reply({
      embeds: [embeds.primary(`${E.loading} Measuring...`, 'Ping')],
      withResponse: true,
    });

    const roundTrip = sent.resource.message.createdTimestamp - interaction.createdTimestamp;
    const apiPing = Math.round(interaction.client.ws.ping); // -1 for the first minute after start-up
    const slowest = Math.max(roundTrip, apiPing);

    const description =
      `${statusFor(slowest)}\n\n` +
      `╰ ${tag('Response', `${roundTrip} ms`)}\n` +
      `╰ ${tag('API latency', apiPing >= 0 ? `${apiPing} ms` : 'measuring...')}\n` +
      `╰ ${tag('Uptime', formatUptime(process.uptime()))}`;

    const embed = embeds.primary(description, `${E.ping} Pong!`).setFooter({
      text: `Requested by ${interaction.user.username}  •  ULTRON`,
      iconURL: interaction.user.displayAvatarURL(),
    });

    await interaction.editReply({ embeds: [embed] });
  },
};
