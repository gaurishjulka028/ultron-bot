const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('loop')
    .setDescription('Set loop mode')
    .addStringOption(option =>
      option
        .setName('mode')
        .setDescription('Loop mode to set')
        .setRequired(true)
        .addChoices(
          { name: '🔂 Track — loop current song', value: 'track' },
          { name: '🔁 Queue — loop entire queue', value: 'queue' },
          { name: '➡️ Off — disable loop', value: 'off' }
        )
    ),

  async execute(interaction, client) {
    const player = client.lavalink.getPlayer(interaction.guild.id);

    if (!player || !player.playing) {
      return interaction.reply({
        content: '❌ Nothing is playing right now!',
        flags: MessageFlags.Ephemeral
      });
    }

    if (interaction.member.voice.channelId !== player.voiceChannelId) {
      return interaction.reply({
        content: '❌ Join my voice channel first!',
        flags: MessageFlags.Ephemeral
      });
    }

    const mode = interaction.options.getString('mode');
    await player.setRepeatMode(mode);

    const modeText = {
      track: '🔂 Looping current track!',
      queue: '🔁 Looping entire queue!',
      off:   '➡️ Loop disabled!'
    };

    // Update now playing embed to reflect new loop state
    const msg = client.nowPlayingMessages.get(interaction.guild.id);
    if (msg && player.queue.current) {
      await msg.edit({
        embeds: [client.buildPlayerEmbed(player.queue.current, player)]
      });
    }

    const embed = new EmbedBuilder()
      .setColor('#00FFFF')
      .setDescription(
        `<a:u_infinity:1491391400208633978> **Loop Updated!**\n\n` +
        `╰ ${modeText[mode]}`
      )
      .setFooter({ text: `Set by ${interaction.user.username}  •  ULTRON Music` })
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  }
};