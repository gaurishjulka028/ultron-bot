// commands/configuration/setup.js
// /setup welcome | autorole | view | test | disable
// Admins (Manage Server) configure ULTRON for their server. Settings are saved
// per server in the database, so they survive restarts.

const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  InteractionContextType,
  ChannelType,
  GatewayIntentBits,
  MessageFlags,
} = require('discord.js');
const { embeds, EMOJI } = require('../../utils/theme');
const { getGuildSettings, updateGuildSettings } = require('../../utils/db');
const { DEFAULT_WELCOME, buildWelcomeMessage } = require('../../utils/welcome');

const fail = (interaction, message) =>
  interaction.reply({
    embeds: [embeds.error(`${EMOJI.error} ${message}`)],
    flags: MessageFlags.Ephemeral,
  });

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setup')
    .setDescription('Configure ULTRON for this server.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .setContexts(InteractionContextType.Guild)
    .addSubcommand((sub) =>
      sub
        .setName('welcome')
        .setDescription('Set where welcome messages are sent, and what they say.')
        .addChannelOption((option) =>
          option
            .setName('channel')
            .setDescription('Channel for welcome messages')
            .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
            .setRequired(true)
        )
        .addStringOption((option) =>
          option
            .setName('message')
            .setDescription('Use {user} {username} {server} {membercount}. Leave empty to keep the current one.')
            .setMaxLength(500)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName('autorole')
        .setDescription('Give every new member a role automatically.')
        .addRoleOption((option) =>
          option.setName('role').setDescription('The role to assign').setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName('logs')
        .setDescription('Choose where moderation actions are logged.')
        .addChannelOption((option) =>
          option
            .setName('channel')
            .setDescription('Channel for the moderation log')
            .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
            .setRequired(true)
        )
    )
    .addSubcommand((sub) => sub.setName('view').setDescription('Show the current setup.'))
    .addSubcommand((sub) => sub.setName('test').setDescription('Preview the welcome message (only you see it).'))
    .addSubcommand((sub) =>
      sub
        .setName('disable')
        .setDescription('Turn a feature off.')
        .addStringOption((option) =>
          option
            .setName('feature')
            .setDescription('What to turn off')
            .setRequired(true)
            .addChoices(
              { name: 'Welcome messages', value: 'welcome' },
              { name: 'Auto-role', value: 'autorole' },
              { name: 'Moderation logs', value: 'logs' }
            )
        )
    ),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const guild = interaction.guild;
    const me = guild.members.me;

    // ---------------------------------------------------------------- welcome
    if (sub === 'welcome') {
      const channel = interaction.options.getChannel('channel', true);
      const message = interaction.options.getString('message');

      // Make sure the bot can actually post there, so it doesn't fail silently later.
      const perms = channel.permissionsFor(me);
      const needed = [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.EmbedLinks,
      ];
      if (!perms || !perms.has(needed)) {
        return fail(
          interaction,
          `I need **View Channel**, **Send Messages** and **Embed Links** in ${channel}. Fix that and run the command again.`
        );
      }

      const changes = { welcome_channel_id: channel.id };
      if (message) changes.welcome_message = message;
      updateGuildSettings(guild.id, changes);

      return interaction.reply({
        embeds: [
          embeds.success(
            `${EMOJI.success} Welcome messages will be sent in ${channel}.\nUse \`/setup test\` to preview one.`
          ),
        ],
      });
    }

    // ------------------------------------------------------------------ logs
    if (sub === 'logs') {
      const channel = interaction.options.getChannel('channel', true);
      const perms = channel.permissionsFor(me);
      const needed = [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks];
      if (!perms || !perms.has(needed)) {
        return fail(
          interaction,
          `I need **View Channel**, **Send Messages** and **Embed Links** in ${channel}. Fix that and run the command again.`
        );
      }

      updateGuildSettings(guild.id, { log_channel_id: channel.id });
      return interaction.reply({
        embeds: [embeds.success(`${EMOJI.success} Moderation actions will be logged in ${channel}.`)],
      });
    }

    // --------------------------------------------------------------- autorole
    if (sub === 'autorole') {
      const role = interaction.options.getRole('role', true);

      if (role.id === guild.id) return fail(interaction, "You can't use @everyone as the auto-role.");
      if (role.managed) return fail(interaction, 'That role is managed by an integration and can\'t be assigned.');
      if (!me.permissions.has(PermissionFlagsBits.ManageRoles)) {
        return fail(interaction, 'I need the **Manage Roles** permission to hand out roles.');
      }
      if (role.position >= me.roles.highest.position) {
        return fail(interaction, `${role} is above my highest role. Drag my role above it in Server Settings → Roles.`);
      }
      // Stops a moderator from using the bot to hand out a role above their own.
      const isOwner = interaction.user.id === guild.ownerId;
      if (!isOwner && role.position >= interaction.member.roles.highest.position) {
        return fail(interaction, 'You can only set an auto-role that is below your own highest role.');
      }

      updateGuildSettings(guild.id, { autorole_id: role.id });
      return interaction.reply({
        embeds: [embeds.success(`${EMOJI.success} New members will automatically get ${role}.`)],
        allowedMentions: { parse: [] },
      });
    }

    // ------------------------------------------------------------------ view
    if (sub === 'view') {
      const settings = getGuildSettings(guild.id);
      const embed = embeds
        .primary(null, `Setup for ${guild.name}`)
        .addFields(
          {
            name: 'Welcome channel',
            value: settings.welcome_channel_id ? `<#${settings.welcome_channel_id}>` : 'Not set',
            inline: true,
          },
          {
            name: 'Auto-role',
            value: settings.autorole_id ? `<@&${settings.autorole_id}>` : 'Not set',
            inline: true,
          },
          {
            name: 'Log channel',
            value: settings.log_channel_id ? `<#${settings.log_channel_id}>` : 'Not set',
            inline: true,
          },
          {
            name: 'Welcome message',
            value: settings.welcome_message || `Default: ${DEFAULT_WELCOME}`,
          }
        );

      // Honest warning if the bot is running without the Server Members intent.
      if (!interaction.client.options.intents.has(GatewayIntentBits.GuildMembers)) {
        embed.addFields({
          name: `${EMOJI.warning} Member events are off`,
          value: 'Welcome messages and auto-roles will not run until the bot owner enables the Server Members intent.',
        });
      }

      return interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });
    }

    // ------------------------------------------------------------------ test
    if (sub === 'test') {
      const settings = getGuildSettings(guild.id);
      return interaction.reply({
        ...buildWelcomeMessage(interaction.member, settings.welcome_message),
        flags: MessageFlags.Ephemeral,
      });
    }

    // --------------------------------------------------------------- disable
    if (sub === 'disable') {
      const feature = interaction.options.getString('feature', true);
      if (feature === 'welcome') updateGuildSettings(guild.id, { welcome_channel_id: null, welcome_message: null });
      if (feature === 'autorole') updateGuildSettings(guild.id, { autorole_id: null });
      if (feature === 'logs') updateGuildSettings(guild.id, { log_channel_id: null });
      const labels = { welcome: 'Welcome messages', autorole: 'Auto-role', logs: 'Moderation logs' };

      return interaction.reply({
        embeds: [
          embeds.success(
            `${EMOJI.success} ${labels[feature]} turned off.`
          ),
        ],
      });
    }
  },
};
