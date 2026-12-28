const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('volume')
    .setDescription('Change or check the music volume')
    .addIntegerOption(option =>
      option
        .setName('level')
        .setDescription('Volume level (1-100)')
        .setMinValue(1)
        .setMaxValue(100)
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

    const level = interaction.options.getInteger('level');
    const current = player.volume;

    // No level = show current volume
    if (!level) {
      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor('#00FFFF')
            .setDescription(
              `🔊 **Current Volume**\n` +
              `╰ ${buildVolumeBar(current)}`
            )
            .setFooter({ text: 'ULTRON Music  •  Powered by Lavalink' })
        ]
      });
    }

    if (interaction.member.voice.channelId !== player.voiceChannelId) {
      return interaction.reply({
        content: '❌ Join my voice channel first!',
        flags: MessageFlags.Ephemeral
      });
    }

    await player.setVolume(level);

    const embed = new EmbedBuilder()
      .setColor('#00FFFF')
      .setDescription(
        `🔊 **Volume Updated!**\n` +
        `╰ ${buildVolumeBar(level)}`
      )
      .setFooter({ text: `Set by ${interaction.user.username}  •  ULTRON Music` })
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  }
};

function buildVolumeBar(level) {
  const filled = Math.round(level / 10);
  const empty = 10 - filled;
  return `${'█'.repeat(filled)}${'░'.repeat(empty)} \`${level}%\``;
}