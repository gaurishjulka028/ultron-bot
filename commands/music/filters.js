const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');

const FILTERS = {
  bassboost: {
    label: 'Bassboost',
    emoji: '🔊',
    description: 'Heavy bass enhancement',
    apply: async (fm) => {
      await fm.setEQ([
        { band: 0, gain: 0.6 },  { band: 1, gain: 0.55 },
        { band: 2, gain: 0.5 },  { band: 3, gain: 0.4 },
        { band: 4, gain: 0.25 }, { band: 5, gain: 0.0 },
        { band: 6, gain: -0.25 },{ band: 7, gain: -0.45 },
        { band: 8, gain: -0.55 },{ band: 9, gain: -0.7 },
        { band: 10, gain: -0.3 },{ band: 11, gain: -0.25 },
        { band: 12, gain: 0.0 }, { band: 13, gain: 0.0 },
        { band: 14, gain: 0.0 },
      ]);
    }
  },
  nightcore: {
    label: 'Nightcore',
    emoji: '🌙',
    description: 'Speeds up and pitches up the audio',
    apply: async (fm) => {
      await fm.toggleNightcore(); // ✅ built-in method
    }
  },
  vaporwave: {
    label: 'Vaporwave',
    emoji: '🌊',
    description: 'Slows down and pitches down the audio',
    apply: async (fm) => {
      await fm.toggleVaporwave(); // ✅ built-in method
    }
  },
  '8d': {
    label: '8D Audio',
    emoji: '🎧',
    description: 'Rotating audio — use headphones!',
    apply: async (fm) => {
      await fm.toggleRotation({ rotationHz: 0.2 });
    }
  },
  karaoke: {
    label: 'Karaoke',
    emoji: '🎤',
    description: 'Removes vocals from the track',
    apply: async (fm) => {
      await fm.toggleKaraoke({ level: 1.0, monoLevel: 1.0, filterBand: 220.0, filterWidth: 100.0 });
    }
  },
  tremolo: {
    label: 'Tremolo',
    emoji: '〰️',
    description: 'Rapidly fluctuates the volume',
    apply: async (fm) => {
      await fm.toggleTremolo({ frequency: 4.0, depth: 0.75 });
    }
  },
  vibrato: {
    label: 'Vibrato',
    emoji: '🎵',
    description: 'Rapidly fluctuates the pitch',
    apply: async (fm) => {
      await fm.toggleVibrato({ frequency: 4.0, depth: 0.75 });
    }
  },
  rotation: {
    label: 'Rotation',
    emoji: '🔄',
    description: 'Audio rotates between left and right',
    apply: async (fm) => {
      await fm.toggleRotation({ rotationHz: 0.5 });
    }
  },
  soft: {
    label: 'Soft',
    emoji: '🌸',
    description: 'Softens audio with low pass filter',
    apply: async (fm) => {
      await fm.toggleLowPass({ smoothing: 20.0 });
    }
  },
  pop: {
    label: 'Pop',
    emoji: '🎶',
    description: 'Pop equalizer preset',
    apply: async (fm) => {
      await fm.setEQ([
        { band: 0, gain: -0.25 }, { band: 1, gain: 0.48 },
        { band: 2, gain: 0.59 },  { band: 3, gain: 0.72 },
        { band: 4, gain: 0.56 },  { band: 5, gain: 0.15 },
        { band: 6, gain: -0.24 }, { band: 7, gain: -0.24 },
        { band: 8, gain: -0.16 }, { band: 9, gain: -0.16 },
      ]);
    }
  },
  rock: {
    label: 'Rock',
    emoji: '🎸',
    description: 'Rock equalizer preset',
    apply: async (fm) => {
      await fm.setEQ([
        { band: 0, gain: 0.3 },   { band: 1, gain: 0.25 },
        { band: 2, gain: 0.2 },   { band: 3, gain: 0.1 },
        { band: 4, gain: 0.05 },  { band: 5, gain: -0.05 },
        { band: 6, gain: -0.15 }, { band: 7, gain: -0.2 },
        { band: 8, gain: -0.1 },  { band: 9, gain: -0.05 },
      ]);
    }
  },
  off: {
    label: 'Off',
    emoji: '❌',
    description: 'Remove all filters',
    apply: async (fm) => {
      await fm.resetFilters();
    }
  }
};

module.exports = {
  data: new SlashCommandBuilder()
    .setName('filter')
    .setDescription('Apply audio filters to the music')
    .addStringOption(option =>
      option
        .setName('preset')
        .setDescription('Choose a filter preset')
        .setRequired(true)
        .addChoices(
          ...Object.entries(FILTERS).map(([value, f]) => ({
            name: `${f.emoji} ${f.label}`,
            value
          }))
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

    await interaction.deferReply();

    const preset = interaction.options.getString('preset');
    const filter = FILTERS[preset];

    try {
      // Always reset first — clean slate
      await player.filterManager.resetFilters();

      // Apply selected filter
      await filter.apply(player.filterManager);

      const embed = new EmbedBuilder()
        .setColor('#00FFFF')
        .setDescription(
          `${filter.emoji} **Filter ${preset === 'off' ? 'Removed' : 'Applied'}!**\n\n` +
          `<a:U_music:864336300614090752> **Preset**\n` +
          `╰ \`${filter.label}\`\n\n` +
          `<a:u_music2:858946090341761054> **Effect**\n` +
          `╰ ${filter.description}`
        )
        .setFooter({ text: `Set by ${interaction.user.username}  •  ULTRON Music` })
        .setTimestamp();

      await interaction.editReply({ embeds: [embed] });

    } catch (error) {
      console.error('[FILTER ERROR]', error);
      await interaction.editReply({
        content: `❌ Filter error: \`${error.message}\``
      });
    }
  }
};