const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('stop')
    .setDescription('Stop music and clear the queue'),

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

    await player.destroy();
    client.nowPlayingMessages.delete(interaction.guild.id);

    const embed = new EmbedBuilder()
      .setColor('#00FFFF')
      .setDescription(
        `<a:U_music:864336300614090752> **Stopped!**\n\n` +
        `╰ Music stopped and queue cleared.`
      )
      .setFooter({ text: `Stopped by ${interaction.user.username}  •  ULTRON Music` })
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  }
};