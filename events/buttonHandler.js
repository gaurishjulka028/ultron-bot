const { Events, EmbedBuilder, MessageFlags } = require('discord.js');

module.exports = {
  name: Events.InteractionCreate,
  once: false,

  async execute(interaction, client) {
    if (!interaction.isButton()) return;
    if (!interaction.customId.startsWith('music_')) return;

    const player = client.lavalink.getPlayer(interaction.guild.id);

    if (!player || !player.playing) {
      return interaction.reply({
        content: '❌ No music is currently playing!',
        flags: MessageFlags.Ephemeral
      });
    }

    if (interaction.member.voice.channelId !== player.voiceChannelId) {
      return interaction.reply({
        content: '❌ Join my voice channel first!',
        flags: MessageFlags.Ephemeral
      });
    }

    const nowPlayingMessages = client.nowPlayingMessages;
    const buildButtons = client.buildButtons;
    const buildPlayerEmbed = client.buildPlayerEmbed;

    switch (interaction.customId) {

      case 'music_pause': {
        await player.pause(!player.paused);
        const msg = nowPlayingMessages.get(interaction.guild.id);
        if (msg) await msg.edit({ components: [buildButtons(player.paused)] });
        await interaction.reply({
          content: player.paused ? '⏸ Paused!' : '▶️ Resumed!',
          flags: MessageFlags.Ephemeral
        });
        break;
      }

      case 'music_skip': {
        await player.skip();
        await interaction.reply({
          content: '⏭ Skipped!',
          flags: MessageFlags.Ephemeral
        });
        break;
      }

      case 'music_stop': {
        await player.destroy();
        nowPlayingMessages.delete(interaction.guild.id);
        await interaction.reply({
          content: '⏹ Stopped and cleared the queue!',
          flags: MessageFlags.Ephemeral
        });
        break;
      }

      case 'music_queue': {
        const tracks = player.queue.tracks.slice(0, 10);

        if (!tracks.length) {
          return interaction.reply({
            content: '📋 No upcoming songs in queue!',
            flags: MessageFlags.Ephemeral
          });
        }

        const queueEmbed = new EmbedBuilder()
          .setColor('#00FFFF')
          .setTitle('<a:u_dance:1491391108666884237> Up Next')
          .setDescription(
            tracks.map((t, i) =>
              `\`${i + 1}.\` **${t.info.title}** — \`${client.msToTime(t.info.duration)}\``
            ).join('\n')
          )
          .setFooter({ text: `${player.queue.tracks.length} song(s) in queue  •  ULTRON Music` })
          .setTimestamp();

        await interaction.reply({
          embeds: [queueEmbed],
          flags: MessageFlags.Ephemeral
        });
        break;
      }

      case 'music_loop': {
        let modeText = '';
        if (player.repeatMode === 'off') {
          await player.setRepeatMode('track');
          modeText = '🔂 Looping current track!';
        } else if (player.repeatMode === 'track') {
          await player.setRepeatMode('queue');
          modeText = '🔁 Looping entire queue!';
        } else {
          await player.setRepeatMode('off');
          modeText = '➡️ Loop disabled!';
        }

        const msg = nowPlayingMessages.get(interaction.guild.id);
        if (msg) {
          await msg.edit({
            embeds: [buildPlayerEmbed(player.queue.current, player)]
          });
        }

        await interaction.reply({
          content: modeText,
          flags: MessageFlags.Ephemeral
        });
        break;
      }
    }
  }
};