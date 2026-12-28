// commands/giveaways/giveaway.js
// /giveaway start | end | reroll | list | cancel
// Needs "Manage Server" by default (server owners can change that in
// Server Settings -> Integrations).

const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  InteractionContextType,
  ChannelType,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
} = require('discord.js');
const { embeds, EMOJI } = require('../../utils/theme');
const { E } = require('../../utils/emojis');
const g = require('../../utils/giveaways');

const fail = (interaction, message) =>
  interaction.reply({ embeds: [embeds.error(`${EMOJI.error} ${message}`)], flags: MessageFlags.Ephemeral });

// A required "giveaway" option that suggests giveaways as you type.
const giveawayOption = (option, description) =>
  option.setName('giveaway').setDescription(description).setRequired(true).setAutocomplete(true);

module.exports = {
  data: new SlashCommandBuilder()
    .setName('giveaway')
    .setDescription('Run giveaways in your server.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .setContexts(InteractionContextType.Guild)
    .addSubcommand((sub) =>
      sub
        .setName('start')
        .setDescription('Start a new giveaway.')
        .addStringOption((o) => o.setName('prize').setDescription('What is being given away').setRequired(true).setMaxLength(100))
        .addStringOption((o) =>
          o.setName('duration').setDescription('How long it runs, like 30m, 2h, 1d or 1d12h').setRequired(true).setMaxLength(20)
        )
        .addIntegerOption((o) => o.setName('winners').setDescription('Number of winners (default 1)').setMinValue(1).setMaxValue(20))
        .addChannelOption((o) =>
          o
            .setName('channel')
            .setDescription('Where to post it (default: this channel)')
            .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
        )
        .addRoleOption((o) => o.setName('role').setDescription('Only members with this role can enter'))
    )
    .addSubcommand((sub) =>
      sub.setName('end').setDescription('End a running giveaway now and pick winners.').addIntegerOption((o) => giveawayOption(o, 'The giveaway to end'))
    )
    .addSubcommand((sub) =>
      sub
        .setName('reroll')
        .setDescription('Pick new winners for a finished giveaway.')
        .addIntegerOption((o) => giveawayOption(o, 'The finished giveaway'))
        .addIntegerOption((o) => o.setName('count').setDescription('How many new winners (default 1)').setMinValue(1).setMaxValue(20))
    )
    .addSubcommand((sub) => sub.setName('list').setDescription('Show this server\'s giveaways.'))
    .addSubcommand((sub) =>
      sub.setName('cancel').setDescription('Cancel a running giveaway without picking winners.').addIntegerOption((o) => giveawayOption(o, 'The giveaway to cancel'))
    ),

  // Suggestions while typing the "giveaway" option.
  async autocomplete(interaction) {
    const typed = interaction.options.getFocused();
    const sub = interaction.options.getSubcommand();
    const filter = sub === 'reroll' ? (row) => row.ended === 1 : sub === 'end' || sub === 'cancel' ? (row) => row.ended === 0 : () => true;
    await interaction.respond(g.suggestions(interaction.guildId, String(typed), filter));
  },

  async execute(interaction, client) {
    const sub = interaction.options.getSubcommand();
    const guild = interaction.guild;

    // ------------------------------------------------------------------ start
    if (sub === 'start') {
      const prize = interaction.options.getString('prize', true).trim();
      const durationMs = g.parseDuration(interaction.options.getString('duration', true));
      const winnerCount = interaction.options.getInteger('winners') ?? 1;
      const channel = interaction.options.getChannel('channel') ?? interaction.channel;
      const role = interaction.options.getRole('role');

      if (durationMs === null) return fail(interaction, 'I could not read that duration. Try `30m`, `2h`, `1d` or `1d12h`.');
      if (durationMs < g.MIN_DURATION_MS) return fail(interaction, 'A giveaway must run for at least 1 minute.');
      if (durationMs > g.MAX_DURATION_MS) return fail(interaction, 'A giveaway can run for 30 days at most.');
      if (role && role.id === guild.id) return fail(interaction, 'Pick a specific role, not @everyone.');
      if (g.activeCount(guild.id) >= g.MAX_ACTIVE_PER_SERVER) {
        return fail(interaction, `This server already has ${g.MAX_ACTIVE_PER_SERVER} running giveaways. End one first.`);
      }

      const perms = channel.permissionsFor(guild.members.me);
      const needed = [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks];
      if (!perms || !perms.has(needed)) {
        return fail(interaction, `I need **View Channel**, **Send Messages** and **Embed Links** in ${channel}.`);
      }

      // Save first (we need the id for the button), then post, then remember the message.
      const giveaway = g.createGiveaway({
        guildId: guild.id,
        channelId: channel.id,
        hostId: interaction.user.id,
        prize,
        winnerCount,
        requiredRoleId: role?.id,
        durationMs,
      });

      let message;
      try {
        message = await channel.send(g.buildMessage(giveaway, g.lookLike(client, giveaway)));
      } catch (error) {
        g.deleteGiveaway(giveaway.id);
        throw error;
      }
      g.setMessageId(giveaway.id, message.id);

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setLabel('View giveaway').setStyle(ButtonStyle.Link).setURL(message.url)
      );
      return interaction.reply({
        embeds: [embeds.success(`${EMOJI.success} Giveaway **#${giveaway.id}** started in ${channel}.`)],
        components: [row],
        flags: MessageFlags.Ephemeral,
      });
    }

    // Every other subcommand works on an existing giveaway from this server.
    if (sub === 'list') {
      const rows = g.listGiveaways(guild.id).slice(0, 10);
      if (rows.length === 0) {
        return interaction.reply({
          embeds: [embeds.primary('No giveaways yet. Start one with `/giveaway start`.', `${E.giveaways} Giveaways`)],
          flags: MessageFlags.Ephemeral,
        });
      }
      const lines = rows.map((row) => {
        const when = `<t:${Math.floor(row.ends_at / 1000)}:R>`;
        const state = row.ended ? `Ended ${when}` : `Ends ${when}`;
        const link = row.message_id ? `[${row.prize}](${g.jumpUrl(row)})` : row.prize;
        return `**#${row.id}** • ${link}\n╰ ${state}  •  Entries \`${g.countEntries(row.id)}\`  •  Winners \`${row.winner_count}\``;
      });
      return interaction.reply({
        embeds: [embeds.primary(lines.join('\n\n'), `${E.giveaways} Giveaways`)],
        flags: MessageFlags.Ephemeral,
        allowedMentions: { parse: [] },
      });
    }

    const id = interaction.options.getInteger('giveaway', true);
    const giveaway = g.getGiveaway(id);
    if (!giveaway || giveaway.guild_id !== guild.id) return fail(interaction, 'I could not find that giveaway in this server.');

    // -------------------------------------------------------------------- end
    if (sub === 'end') {
      if (giveaway.ended) return fail(interaction, 'That giveaway has already ended.');
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      const result = await g.endGiveaway(client, id);
      return interaction.editReply({
        embeds: [embeds.success(`${EMOJI.success} Giveaway **#${id}** ended${result && result.winners.length ? '' : ' with no valid entries'}.`)],
      });
    }

    // ----------------------------------------------------------------- reroll
    if (sub === 'reroll') {
      if (!giveaway.ended) return fail(interaction, 'That giveaway is still running. End it first.');
      const count = interaction.options.getInteger('count') ?? 1;
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      const result = await g.rerollGiveaway(client, id, count);
      if (!result || result.winners.length === 0) {
        return interaction.editReply({ embeds: [embeds.error(`${EMOJI.error} Nobody is left to draw. Everyone who entered has already been picked.`)] });
      }
      return interaction.editReply({ embeds: [embeds.success(`${EMOJI.success} Picked ${result.winners.length} new winner${result.winners.length === 1 ? '' : 's'}.`)] });
    }

    // ----------------------------------------------------------------- cancel
    if (sub === 'cancel') {
      if (giveaway.ended) return fail(interaction, 'That giveaway has already ended. Use `/giveaway reroll` if you need a new winner.');
      g.deleteGiveaway(id);
      try {
        const channel = await client.channels.fetch(giveaway.channel_id);
        const message = await channel.messages.fetch(giveaway.message_id);
        await message.delete();
      } catch {
        // The message may already be gone; the giveaway is cancelled either way.
      }
      return interaction.reply({
        embeds: [embeds.success(`${EMOJI.success} Giveaway **#${id}** was cancelled.`)],
        flags: MessageFlags.Ephemeral,
      });
    }
  },
};
