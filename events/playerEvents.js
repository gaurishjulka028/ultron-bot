const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

function buildPlayerEmbed(track, player) {
  const repeatIcon =
    player.repeatMode === 'track' ? '🔂 Track' :
    player.repeatMode === 'queue' ? '🔁 Queue' : '➡️ Off';

  return new EmbedBuilder()
    .setColor('#00FFFF')
    .setDescription(
      `<a:U_music:864336300614090752> **Now Playing**\n` +
      `╰ **[${track.info.title}](${track.info.uri})**\n\n` +
      `<a:u_music2:858946090341761054> **Artist**\n` +
      `╰ ${track.info.author}\n\n` +
      `<a:u_loading:839809611334549544> **Duration**\n` +
      `╰ \`${msToTime(track.info.duration)}\`\n\n` +
      `<a:u_moon:864093199252979732> **Source**\n` +
      `╰ \`${track.info.sourceName}\`\n\n` +
      `<a:u_rainbow_heart:860472677662720020> **Requested By**\n` +
      `╰ ${track.requester ?? 'Unknown'}\n\n` +
      `<a:u_infinity:1491391400208633978> **Loop**\n` +
      `╰ \`${repeatIcon}\`\n\n` +
      `<a:u_dance:1491391108666884237> **Queue**\n` +
      `╰ \`${player.queue.tracks.length} song(s) remaining\``
    )
    .setThumbnail(track.info.artworkUrl)
    .setFooter({ text: 'ULTRON Music  •  Powered by Lavalink' })
    .setTimestamp();
}

function buildButtons(isPaused = false) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('music_pause')
      .setLabel(isPaused ? '▶ Resume' : '⏸ Pause')
      .setStyle(isPaused ? ButtonStyle.Success : ButtonStyle.Secondary),

    new ButtonBuilder()
      .setCustomId('music_skip')
      .setLabel('⏭ Skip')
      .setStyle(ButtonStyle.Primary),

    new ButtonBuilder()
      .setCustomId('music_stop')
      .setLabel('⏹ Stop')
      .setStyle(ButtonStyle.Danger),

    new ButtonBuilder()
      .setCustomId('music_queue')
      .setLabel('📋 Queue')
      .setStyle(ButtonStyle.Secondary),

    new ButtonBuilder()
      .setCustomId('music_loop')
      .setLabel('🔁 Loop')
      .setStyle(ButtonStyle.Success)
  );
}

function msToTime(ms) {
  const minutes = Math.floor(ms / 60000);
  const seconds = ((ms % 60000) / 1000).toFixed(0);
  return `${minutes}:${seconds.padStart(2, '0')}`;
}

module.exports = (client) => {
  const nowPlayingMessages = new Map();

  client.lavalink.on('trackStart', async (player, track) => {
    const channel = client.channels.cache.get(player.textChannelId);
    if (!channel) return;

    const embed = buildPlayerEmbed(track, player);
    const row = buildButtons(false);

    const msg = await channel.send({ embeds: [embed], components: [row] });
    nowPlayingMessages.set(player.guildId, msg);
  });

  client.lavalink.on('trackEnd', async (player) => {
    const msg = nowPlayingMessages.get(player.guildId);
    if (!msg) return;

    try {
      const disabledRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('music_pause').setLabel('⏸ Pause').setStyle(ButtonStyle.Secondary).setDisabled(true),
        new ButtonBuilder().setCustomId('music_skip').setLabel('⏭ Skip').setStyle(ButtonStyle.Primary).setDisabled(true),
        new ButtonBuilder().setCustomId('music_stop').setLabel('⏹ Stop').setStyle(ButtonStyle.Danger).setDisabled(true),
        new ButtonBuilder().setCustomId('music_queue').setLabel('📋 Queue').setStyle(ButtonStyle.Secondary).setDisabled(true),
        new ButtonBuilder().setCustomId('music_loop').setLabel('🔁 Loop').setStyle(ButtonStyle.Success).setDisabled(true),
      );
      await msg.edit({ components: [disabledRow] });
    } catch {}
  });

  client.lavalink.on('queueEnd', async (player) => {
    const channel = client.channels.cache.get(player.textChannelId);
    nowPlayingMessages.delete(player.guildId);

    if (channel) {
      await channel.send({
        embeds: [
          new EmbedBuilder()
            .setColor('#00FFFF')
            .setDescription(
              `<a:U_music:864336300614090752> **Queue Finished!**\n\n` +
              `╰ All songs have been played. Add more with \`/play\`!`
            )
            .setFooter({ text: 'ULTRON Music  •  Powered by Lavalink' })
            .setTimestamp()
        ]
      });
    }
  });

  client.lavalink.on('playerDestroy', (player) => {
    nowPlayingMessages.delete(player.guildId);
  });

  // Export helpers for button handler
  client.buildPlayerEmbed = buildPlayerEmbed;
  client.buildButtons = buildButtons;
  client.nowPlayingMessages = nowPlayingMessages;
  client.msToTime = msToTime;
};