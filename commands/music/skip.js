const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('skip')
    .setDescription('Skip the current song')
    .addIntegerOption(option =>
      option
        .setName('amount')
        .setDescription('Number of songs to skip (default: 1)')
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

    if (interaction.member.voice.channelId !== player.voiceChannelId) {
      return interaction.reply({
        content: '❌ Join my voice channel first!',
        flags: MessageFlags.Ephemeral
      });
    }

    const amount = interaction.options.getInteger('amount') ?? 1;

    // Skip multiple songs by removing them from queue first
    if (amount > 1) {
      const toRemove = Math.min(amount - 1, player.queue.tracks.length);
      for (let i = 0; i < toRemove; i++) {
        player.queue.tracks.shift();
      }
    }

    await player.skip();

    const embed = new EmbedBuilder()
      .setColor('#00FFFF')
      .setDescription(
        `<a:U_music:864336300614090752> **Skipped!**\n\n` +
        `╰ Skipped \`${amount}\` song(s)\n\n` +
        `<a:u_dance:1491391108666884237> **Queue**\n` +
        `╰ \`${player.queue.tracks.length} song(s) remaining\``
      )
      .setFooter({ text: `Skipped by ${interaction.user.username}  •  ULTRON Music` })
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  }
};