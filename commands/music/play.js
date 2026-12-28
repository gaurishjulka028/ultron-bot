const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('play')
    .setDescription('Play a song or playlist')
    .addStringOption(option =>
      option
        .setName('query')
        .setDescription('Song name or URL (YouTube/Spotify/SoundCloud)')
        .setRequired(true)
    ),

  async execute(interaction, client) {
    const voiceChannel = interaction.member.voice.channel;

    if (!voiceChannel) {
      return interaction.reply({
        content: '❌ Join a voice channel first!',
        flags: MessageFlags.Ephemeral
      });
    }

    await interaction.deferReply();

    const query = interaction.options.getString('query');

    try {
      // Get or create player for this guild
      let player = client.lavalink.getPlayer(interaction.guild.id);

      if (!player) {
        player = await client.lavalink.createPlayer({
          guildId: interaction.guild.id,
          voiceChannelId: voiceChannel.id,
          textChannelId: interaction.channel.id,
          selfDeaf: true,
          selfMute: false,
          volume: 100,
        });
      }

      // Connect to voice if not connected
      if (!player.connected) {
        await player.connect();
      }

      // Search for the track
      const result = await player.search(
      { query, source: 'ytsearch' },
      interaction.user
   );

      if (!result || result.loadType === 'empty' || result.loadType === 'error') {
        return interaction.editReply({
          content: '❌ No results found! Try a different search term.'
        });
      }

      // Handle playlist vs single track
      if (result.loadType === 'playlist') {
        for (const track of result.tracks) {
          await player.queue.add(track);
        }

        const embed = new EmbedBuilder()
          .setColor('#00FFFF')
          .setDescription(
            `<a:U_music:864336300614090752> **Playlist Added!**\n\n` +
            `<a:u_music2:858946090341761054> **Playlist**\n` +
            `╰ ${result.playlist?.name ?? 'Unknown Playlist'}\n\n` +
            `<a:u_loading:839809611334549544> **Tracks Added**\n` +
            `╰ \`${result.tracks.length} songs\`\n\n` +
            `<a:u_rainbow_heart:860472677662720020> **Requested By**\n` +
            `╰ ${interaction.user}`
          )
          .setFooter({ text: 'ULTRON Music  •  Powered by Lavalink' })
          .setTimestamp();

        await interaction.editReply({ embeds: [embed] });

      } else {
        // Single track
        const track = result.tracks[0];
        await player.queue.add(track);

        const embed = new EmbedBuilder()
          .setColor('#00FFFF')
          .setDescription(
            `<a:U_music:864336300614090752> **Added to Queue!**\n\n` +
            `<a:u_music2:858946090341761054> **Track**\n` +
            `╰ [${track.info.title}](${track.info.uri})\n\n` +
            `<a:u_loading:839809611334549544> **Duration**\n` +
            `╰ \`${client.msToTime(track.info.duration)}\`\n\n` +
            `<a:u_moon:864093199252979732> **Artist**\n` +
            `╰ ${track.info.author}\n\n` +
            `<a:u_rainbow_heart:860472677662720020> **Requested By**\n` +
            `╰ ${interaction.user}`
          )
          .setThumbnail(track.info.artworkUrl)
          .setFooter({ text: 'ULTRON Music  •  Powered by Lavalink' })
          .setTimestamp();

        await interaction.editReply({ embeds: [embed] });
      }

      // Start playing if not already
      if (!player.playing) await player.play();

    } catch (error) {
      console.error('[PLAY ERROR]', error);
      await interaction.editReply({
        content: `❌ Something went wrong: \`${error.message}\``
      });
    }
  }
};