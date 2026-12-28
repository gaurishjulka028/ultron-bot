// commands/moderation/automod.js
// /automod status | toggle | action | words add/remove/list | domains add/remove/list | exempt
const { SlashCommandBuilder, PermissionFlagsBits, InteractionContextType, MessageFlags } = require('discord.js');
const { embeds } = require('../../utils/theme');
const { E } = require('../../utils/emojis');
const { section, blocks } = require('../../utils/layout');
const { deny } = require('../../utils/moderation');
const automod = require('../../utils/automod');

const moduleChoices = [...Object.entries(automod.MODULES).map(([value, name]) => ({ name, value })), { name: 'All modules', value: 'all' }];
const actionChoices = Object.entries(automod.ACTIONS).map(([value, name]) => ({ name, value }));

const listGroup = (group, kind, noun) =>
  group
    .setName(`${kind}s`)
    .setDescription(`Manage the ${noun} list`)
    .addSubcommand((s) => s.setName('add').setDescription(`Add a ${noun}`).addStringOption((o) => o.setName(kind).setDescription(`The ${noun}`).setRequired(true).setMaxLength(60)))
    .addSubcommand((s) => s.setName('remove').setDescription(`Remove a ${noun}`).addStringOption((o) => o.setName(kind).setDescription(`The ${noun}`).setRequired(true).setMaxLength(60)))
    .addSubcommand((s) => s.setName('list').setDescription(`Show the ${noun} list`));

const reply = (interaction, description, title) =>
  interaction.reply({ embeds: [embeds.primary(description, title)], flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });

module.exports = {
  data: new SlashCommandBuilder()
    .setName('automod')
    .setDescription('Automatically remove spam, links, invites and blocked words')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .setContexts(InteractionContextType.Guild)
    .addSubcommand((s) => s.setName('status').setDescription('Show the current AutoMod settings'))
    .addSubcommand((s) =>
      s.setName('toggle').setDescription('Turn a rule on or off')
        .addStringOption((o) => o.setName('module').setDescription('Which rule').setRequired(true).addChoices(...moduleChoices))
        .addBooleanOption((o) => o.setName('enabled').setDescription('On or off').setRequired(true))
    )
    .addSubcommand((s) =>
      s.setName('action').setDescription('Choose what happens when a rule is broken')
        .addStringOption((o) => o.setName('type').setDescription('Action').setRequired(true).addChoices(...actionChoices))
    )
    .addSubcommandGroup((g) => listGroup(g, 'word', 'blocked word'))
    .addSubcommandGroup((g) => listGroup(g, 'domain', 'allowed domain'))
    .addSubcommand((s) =>
      s.setName('exempt').setDescription('Skip a channel or role when checking messages')
        .addChannelOption((o) => o.setName('channel').setDescription('Channel to exempt'))
        .addRoleOption((o) => o.setName('role').setDescription('Role to exempt'))
        .addBooleanOption((o) => o.setName('remove').setDescription('Remove the exemption instead'))
    ),

  async execute(interaction) {
    const guildId = interaction.guildId;
    const group = interaction.options.getSubcommandGroup(false);
    const sub = interaction.options.getSubcommand();

    // ----------------------------------------------------------- word / domain lists
    if (group) {
      const kind = group === 'words' ? 'word' : 'domain';
      if (sub === 'list') {
        const items = automod.listEntries(guildId, kind);
        const shown = kind === 'domain' ? [...automod.DEFAULT_DOMAINS.map((d) => `${d} (default)`), ...items] : items;
        const body = shown.length
          ? kind === 'word'
            ? `||${items.map((w) => w).join(', ')}||`  // hidden until clicked, so the list is not shown to everyone nearby
            : shown.map((d) => `╰ \`${d}\``).join('\n')
          : 'Nothing here yet.';
        return reply(interaction, body, `${E.mod} ${kind === 'word' ? 'Blocked words' : 'Allowed domains'}`);
      }
      const value = interaction.options.getString(kind, true);
      if (sub === 'add') {
        const result = automod.addEntry(guildId, kind, value);
        if (!result.ok) return deny(interaction, result.reason === 'limit' ? `You reached the limit of ${automod.LIMITS[kind]}.` : `That ${kind} is not valid.`);
        return reply(interaction, result.added ? `╰ Added **${result.value}**` : `╰ **${result.value}** is already on the list`, `${E.tick} List updated`);
      }
      const removed = automod.removeEntry(guildId, kind, value);
      return removed ? reply(interaction, `╰ Removed **${value.toLowerCase().trim()}**`, `${E.tick} List updated`) : deny(interaction, 'That is not on the list.');
    }

    // --------------------------------------------------------------------- status
    if (sub === 'status') {
      const s = automod.getSettings(guildId);
      const rules = Object.entries(automod.MODULES).map(([key, name]) => `╰ ${s[key] ? E.tick : E.cross} ${name}`);
      const description = blocks(
        section(E.mod, 'Rules', rules),
        section(E.settings, 'Action', [automod.ACTIONS[s.action]]),
        section(E.config, 'Lists', [
          `Blocked words \`${automod.listEntries(guildId, 'word').length}\`  •  Allowed domains \`${automod.listEntries(guildId, 'domain').length + automod.DEFAULT_DOMAINS.length}\``,
          `Exempt channels \`${s.exempt_channels.length}\`  •  Exempt roles \`${s.exempt_roles.length}\``,
        ]),
        '╰ Members with Manage Messages are never checked.'
      );
      return interaction.reply({ embeds: [embeds.primary(description, `${E.mod} AutoMod`)], flags: MessageFlags.Ephemeral });
    }

    // --------------------------------------------------------------------- toggle
    if (sub === 'toggle') {
      const key = interaction.options.getString('module', true);
      const on = interaction.options.getBoolean('enabled', true) ? 1 : 0;
      const keys = key === 'all' ? Object.keys(automod.MODULES) : [key];
      automod.updateSettings(guildId, Object.fromEntries(keys.map((k) => [k, on])));
      const name = key === 'all' ? 'All rules' : automod.MODULES[key];
      return reply(interaction, `╰ ${name} ${on ? 'turned on' : 'turned off'}`, `${E.tick} AutoMod updated`);
    }

    // --------------------------------------------------------------------- action
    if (sub === 'action') {
      const type = interaction.options.getString('type', true);
      automod.updateSettings(guildId, { action: type });
      return reply(interaction, `╰ ${automod.ACTIONS[type]}`, `${E.tick} Action set`);
    }

    // --------------------------------------------------------------------- exempt
    if (sub === 'exempt') {
      const channel = interaction.options.getChannel('channel');
      const role = interaction.options.getRole('role');
      if (!!channel === !!role) return deny(interaction, 'Pick either a channel or a role.');
      const remove = interaction.options.getBoolean('remove') ?? false;
      const ok = automod.setExempt(guildId, channel ? 'channel' : 'role', (channel ?? role).id, !remove);
      if (!ok) return deny(interaction, `You reached the limit of ${automod.LIMITS.exempt}.`);
      return reply(interaction, `╰ ${channel ?? role} ${remove ? 'is checked again' : 'is now exempt'}`, `${E.tick} AutoMod updated`);
    }
  },
};
