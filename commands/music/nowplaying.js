const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('nowplaying')
    .setDescription('Shows the currently playing song'),

  async execute(interaction, client) {
    const player = client.lavalink.getPlayer(interaction.guild.id);

    if (!player || !player.playing) {
      return interaction.reply({
        content: '❌ Nothing is playing right now!',
        flags: MessageFlags.Ephemeral
      });
    }

    const track = player.queue.current;

    // Build progress bar
    const position = player.position;
    const duration = track.info.duration;
    const percent = Math.floor((position / duration) * 15);
    const bar = '█'.repeat(percent) + '░'.repeat(15 - percent);
    const progressBar = `\`${client.msToTime(position)} ${bar} ${client.msToTime(duration)}\``;

    const repeatIcon =
      player.repeatMode === 'track' ? '🔂 Track' :
      player.repeatMode === 'queue' ? '🔁 Queue' : '➡️ Off';

    const embed = new EmbedBuilder()
      .setColor('#00FFFF')
      .setDescription(
        `<a:U_music:864336300614090752> **Now Playing**\n` +
        `╰ **[${track.info.title}](${track.info.uri})**\n\n` +
        `<a:u_music2:858946090341761054> **Artist**\n` +
        `╰ ${track.info.author}\n\n` +
        `${progressBar}\n\n` +
        `<:u_infinity:1563097778664771654> **Loop**\n` +
        `╰ \`${repeatIcon}\`\n\n` +
        `<a:u_dance:1491391108666884237> **Queue**\n` +
        `╰ \`${player.queue.tracks.length} song(s) remaining\`\n\n` +
        `<a:u_rainbow_heart:860472677662720020> **Requested By**\n` +
        `╰ ${track.requester ?? 'Unknown'}`
      )
      .setThumbnail(track.info.artworkUrl)
      .setFooter({ text: 'ULTRON Music  •  Powered by Lavalink' })
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  }
};