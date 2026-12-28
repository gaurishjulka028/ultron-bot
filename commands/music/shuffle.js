const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('shuffle')
    .setDescription('Shuffle the music queue'),

  async execute(interaction, client) {
    const player = client.lavalink.getPlayer(interaction.guild.id);

    if (!player || !player.playing) {
      return interaction.reply({
        content: '❌ Nothing is playing right now!',
        flags: MessageFlags.Ephemeral
      });
    }

    if (player.queue.tracks.length < 2) {
      return interaction.reply({
        content: '❌ Need at least 2 songs in queue to shuffle!',
        flags: MessageFlags.Ephemeral
      });
    }

    if (interaction.member.voice.channelId !== player.voiceChannelId) {
      return interaction.reply({
        content: '❌ Join my voice channel first!',
        flags: MessageFlags.Ephemeral
      });
    }

    await player.queue.shuffle();

    const embed = new EmbedBuilder()
      .setColor('#00FFFF')
      .setDescription(
        `🔀 **Queue Shuffled!**\n\n` +
        `╰ \`${player.queue.tracks.length}\` songs shuffled`
      )
      .setFooter({ text: `Shuffled by ${interaction.user.username}  •  ULTRON Music` })
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  }
};