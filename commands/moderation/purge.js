// commands/moderation/purge.js
const { SlashCommandBuilder, PermissionFlagsBits, InteractionContextType, MessageFlags } = require('discord.js');
const { embeds } = require('../../utils/theme');
const { E } = require('../../utils/emojis');
const { deny } = require('../../utils/moderation');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('purge')
    .setDescription('Delete recent messages in this channel')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .setContexts(InteractionContextType.Guild)
    .addIntegerOption((o) => o.setName('amount').setDescription('How many messages (1-100)').setMinValue(1).setMaxValue(100).setRequired(true))
    .addUserOption((o) => o.setName('user').setDescription('Only delete messages from this user')),

  async execute(interaction) {
    const channel = interaction.channel;
    const amount = interaction.options.getInteger('amount', true);
    const user = interaction.options.getUser('user');

    if (!channel.permissionsFor(interaction.guild.members.me)?.has([PermissionFlagsBits.ManageMessages, PermissionFlagsBits.ReadMessageHistory])) {
      return deny(interaction, 'I need **Manage Messages** and **Read Message History** in this channel.');
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    let batch = await channel.messages.fetch({ limit: 100 });
    if (user) batch = batch.filter((m) => m.author.id === user.id);
    const toDelete = [...batch.values()].filter((m) => !m.pinned).slice(0, amount);

    // true = skip messages older than 14 days (Discord cannot bulk delete those)
    const deleted = toDelete.length ? await channel.bulkDelete(toDelete, true) : { size: 0 };

    const lines = [`╰ Deleted \`${deleted.size}\` message${deleted.size === 1 ? '' : 's'}`, ...(user ? [`╰ From ${user}`] : [])];
    if (deleted.size < toDelete.length) lines.push('╰ Messages older than 14 days cannot be deleted');
    await interaction.editReply({ embeds: [embeds.primary(lines.join('\n'), `${E.tick} Channel cleaned`)], allowedMentions: { parse: [] } });
  },
};
