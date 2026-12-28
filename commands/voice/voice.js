// commands/voice/voice.js
// Manage the voice channel you are currently in.
const { SlashCommandBuilder, PermissionFlagsBits, InteractionContextType } = require('discord.js');
const { embeds } = require('../../utils/theme');
const { E } = require('../../utils/emojis');
const { deny, auditReason } = require('../../utils/moderation');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('voice')
    .setDescription('Manage the voice channel you are in')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
    .setContexts(InteractionContextType.Guild)
    .addSubcommand((s) => s.setName('lock').setDescription('Stop new members from joining your voice channel'))
    .addSubcommand((s) => s.setName('unlock').setDescription('Let members join your voice channel again'))
    .addSubcommand((s) => s.setName('limit').setDescription('Set the member limit')
      .addIntegerOption((o) => o.setName('amount').setDescription('0 removes the limit').setMinValue(0).setMaxValue(99).setRequired(true)))
    .addSubcommand((s) => s.setName('rename').setDescription('Rename your voice channel')
      .addStringOption((o) => o.setName('name').setDescription('New name').setRequired(true).setMaxLength(100)))
    .addSubcommand((s) => s.setName('kick').setDescription('Remove a member from your voice channel')
      .addUserOption((o) => o.setName('target').setDescription('The member').setRequired(true))),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const channel = interaction.member.voice.channel;
    if (!channel) return deny(interaction, 'Join a voice channel first.');
    const me = interaction.guild.members.me;
    if (!channel.permissionsFor(me)?.has(PermissionFlagsBits.ManageChannels)) return deny(interaction, `I need **Manage Channels** for ${channel}.`);
    const reason = auditReason(interaction, `voice ${sub}`);
    let done;

    if (sub === 'lock' || sub === 'unlock') {
      await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, { Connect: sub === 'lock' ? false : null }, { reason });
      done = sub === 'lock' ? 'Channel locked' : 'Channel unlocked';
    } else if (sub === 'limit') {
      const amount = interaction.options.getInteger('amount', true);
      await channel.setUserLimit(amount, reason);
      done = amount === 0 ? 'Limit removed' : `Limit set to ${amount}`;
    } else if (sub === 'rename') {
      await channel.setName(interaction.options.getString('name', true), reason);
      done = 'Channel renamed';
    } else {
      const target = interaction.options.getMember('target');
      if (!target || target.voice.channelId !== channel.id) return deny(interaction, 'That member is not in your voice channel.');
      if (target.id === interaction.user.id) return deny(interaction, "You can't kick yourself.");
      if (!channel.permissionsFor(me).has(PermissionFlagsBits.MoveMembers)) return deny(interaction, 'I need **Move Members** to do that.');
      await target.voice.disconnect(reason);
      done = `${target.displayName} removed`;
    }
    await interaction.reply({ embeds: [embeds.primary(`╰ Channel ${channel}\n╰ ${done}`, `${E.tick} Voice updated`)], allowedMentions: { parse: [] } });
  },
};
