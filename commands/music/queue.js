const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('queue')
    .setDescription('Shows the current music queue')
    .addIntegerOption(option =>
      option
        .setName('page')
        .setDescription('Page number')
        .setMinValue(1)
        .setRequired(false)
    ),

  async execute(interaction, client) {
    const player = client.lavalink.getPlayer(interaction.guild.id);

    if (!player || !player.playing) {
      return interaction.reply({
        content: '❌ Nothing is playing right now!',
        flags: MessageFlags.Ephemeral
      });
    }

    const tracks = player.queue.tracks;
    const current = player.queue.current;
    const pageSize = 10;
    const page = (interaction.options.getInteger('page') ?? 1) - 1;
    const totalPages = Math.max(1, Math.ceil(tracks.length / pageSize));

    if (page >= totalPages && tracks.length > 0) {
      return interaction.reply({
        content: `❌ Only \`${totalPages}\` page(s) exist!`,
        flags: MessageFlags.Ephemeral
      });
    }

    const pageTracks = tracks.slice(page * pageSize, (page + 1) * pageSize);

    const queueList = pageTracks.length > 0
      ? pageTracks.map((t, i) => {
          const index = page * pageSize + i + 1;
          return `\`${index}.\` **${t.info.title}** — \`${client.msToTime(t.info.duration)}\``;
        }).join('\n')
      : '╰ No upcoming songs';

    const embed = new EmbedBuilder()
      .setColor('#00FFFF')
      .setTitle('<a:u_dance:1491391108666884237> Music Queue')
      .setDescription(
        `<a:U_music:864336300614090752> **Now Playing**\n` +
        `╰ **${current.info.title}** — \`${client.msToTime(current.info.duration)}\`\n\n` +
        `<a:u_music2:858946090341761054> **Up Next**\n` +
        `${queueList}`
      )
      .setFooter({
        text: `Page ${page + 1}/${totalPages}  •  ${tracks.length} song(s) in queue  •  ULTRON Music`
      })
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  }
};