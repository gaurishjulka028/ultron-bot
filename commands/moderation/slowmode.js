// commands/moderation/slowmode.js
const { SlashCommandBuilder, PermissionFlagsBits, InteractionContextType, ChannelType } = require('discord.js');
const { embeds } = require('../../utils/theme');
const { E } = require('../../utils/emojis');
const { deny } = require('../../utils/moderation');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('slowmode')
    .setDescription('Set how often members can send messages in a channel')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
    .setContexts(InteractionContextType.Guild)
    .addIntegerOption((o) => o.setName('seconds').setDescription('Seconds between messages (0 turns it off)').setMinValue(0).setMaxValue(21600).setRequired(true))
    .addChannelOption((o) => o.setName('channel').setDescription('Channel (default: this one)').addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)),

  async execute(interaction) {
    const channel = interaction.options.getChannel('channel') ?? interaction.channel;
    const seconds = interaction.options.getInteger('seconds', true);
    if (!channel.permissionsFor(interaction.guild.members.me)?.has(PermissionFlagsBits.ManageChannels)) {
      return deny(interaction, `I need **Manage Channels** in ${channel}.`);
    }
    await channel.setRateLimit(seconds, `${interaction.user.username}: slowmode`);
    const text = seconds === 0 ? 'Slowmode turned off' : `Slowmode set to \`${seconds}s\``;
    await interaction.reply({ embeds: [embeds.primary(`╰ Channel ${channel}\n╰ ${text}`, `${E.tick} Slowmode updated`)] });
  },
};
