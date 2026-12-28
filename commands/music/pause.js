const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('pause')
    .setDescription('Pause or resume the music'),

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

    // Toggle pause state
    await player.pause(!player.paused);

    // Update the now playing message buttons
    const msg = client.nowPlayingMessages.get(interaction.guild.id);
    if (msg) await msg.edit({ components: [client.buildButtons(player.paused)] });

    const embed = new EmbedBuilder()
      .setColor('#00FFFF')
      .setDescription(
        player.paused
          ? `<a:u_loading:839809611334549544> **Paused!**\n\n╰ Use \`/pause\` or the button to resume.`
          : `<a:U_music:864336300614090752> **Resumed!**\n\n╰ Music is playing again!`
      )
      .setFooter({ text: `${player.paused ? 'Paused' : 'Resumed'} by ${interaction.user.username}  •  ULTRON Music` })
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  }
};