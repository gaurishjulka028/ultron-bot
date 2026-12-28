const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  ButtonBuilder,
  ButtonStyle,
  ComponentType,
  MessageFlags
} = require('discord.js');

// OPTIONAL styling for categories. Categories themselves are discovered
// automatically from the folders in /commands (commands/<category>/file.js).
// A new folder shows up in /help on its own; add an entry here only if you
// want a custom emoji/description for it. "order" controls dropdown position.
const CATEGORY_META = {
  about:         { label: 'About',         emoji: '<a:ULTRON1:886936949804400711>',      description: 'Bot info, invite and support' },
  information:   { label: 'Information',   emoji: '<a:u_information:858944133715591178>', description: 'Server, member and role info' },
  moderation:    { label: 'Moderation',    emoji: '<a:u_mod:1295661320716161054>',        description: 'Server moderation commands' },
  music:         { label: 'Music',         emoji: '<a:U_music:864336300614090752>',       description: 'Music player commands' },
  configuration: { label: 'Configuration', emoji: '<a:u_settings:842329097741139998>',    description: 'Server setup and settings' },
  utility:       { label: 'Utility',       emoji: '<a:u_commands:1295657666680586332>',   description: 'Useful utility commands' },
  giveaways:     { label: 'Giveaways',     emoji: '<a:u_giveaways:854403282989613116>',   description: 'Run and manage giveaways' },
  stats:         { label: 'Stats',         emoji: '<a:u_stats:879666932159225856>',       description: 'Server and bot statistics' },
  fun:           { label: 'Fun',           emoji: '<a:u_fun:864336257143799879>',         description: 'Games and fun commands' },
  embed:         { label: 'Embed',         emoji: '<a:u_sparkysparks:871639646369644634>', description: 'Build custom embeds' },
  special:       { label: 'Special',       emoji: '<a:u_special:864344327575568394>',     description: 'Special commands' },
  voice:         { label: 'Voice',         emoji: '<a:u_sing:839811429707808808>',        description: 'Voice channel tools' }
};
const DEFAULT_META = { emoji: '<a:u_commands:1295657666680586332>', description: 'Commands' };
const MAX_DESCRIPTION = 3800; // Discord embed description limit is 4096

// Builds the category list from the commands the bot actually loaded.
// Returns { key: { label, emoji, description, color } } — only non-empty categories.
function getCategories(commands) {
  const found = new Set([...commands.values()].map(cmd => cmd.category).filter(Boolean));
  const known = Object.keys(CATEGORY_META).filter(key => found.has(key));  // keeps our preferred order
  const extra = [...found].filter(key => !CATEGORY_META[key]).sort();      // new folders, alphabetical

  const categories = {};
  for (const key of [...known, ...extra]) {
    const meta = CATEGORY_META[key] || {};
    categories[key] = {
      label: meta.label || key.charAt(0).toUpperCase() + key.slice(1),
      emoji: meta.emoji || DEFAULT_META.emoji,
      description: meta.description || DEFAULT_META.description,
      color: '#00FFFF'
    };
  }
  return categories;
}

// One line per command; commands with subcommands (like /setup) get one line each.
function commandLines(categoryCommands) {
  return categoryCommands.flatMap(cmd => {
    const subs = cmd.data.options?.filter(option => option.toJSON().type === 1) ?? [];
    if (subs.length === 0) return [`\`/${cmd.data.name}\` — ${cmd.data.description}`];
    return subs.map(sub => `\`/${cmd.data.name} ${sub.name}\` — ${sub.description}`);
  });
}

// The main home embed shown first
function buildHomeEmbed(client, commands) {
  const categories = getCategories(commands);
  const offers = Object.values(categories).map(c => `╰ ${c.label}`).join('\n');

  return new EmbedBuilder()
    .setColor('#00FFFF')
    .setAuthor({
      name: 'ULTRON Help',
      iconURL: client.user.displayAvatarURL()  // ✅ bot avatar
    })
    .setTitle('Welcome to ULTRON <a:u_rainbow_heart:860472677662720020>')
    .setDescription(
      `Greetings! I am **ULTRON**, your multifaceted Discord companion!\n\n` +
      `<a:u_mod:1295661320716161054> **What I Offer**\n` +
      `${offers}\n\n` +
      `<a:u_lightning:1295780042756067491> **Quick Tip**\n` +
      `╰ Use the dropdown below to explore command categories!\n\n` +
      `<a:u_stats:879666932159225856> **Stats**\n` +
      `╰ \`${commands.size}\` commands  •  \`${client.guilds.cache.size}\` servers`
    )
    .setFooter({
      text: `Developed by legenddev  •  ULTRON`,
      iconURL: client.user.displayAvatarURL()  // ✅ bot avatar in footer
    })
    .setTimestamp();
}

// Category embed shown when user picks from dropdown
function buildCategoryEmbed(client, category, commands) {
  const config = getCategories(commands)[category];
  const categoryCommands = [...commands.values()].filter(cmd => cmd.category === category);

  // Add lines until the embed limit, then say how many were left out
  const lines = commandLines(categoryCommands);
  let commandList = '';
  let shown = 0;
  for (const line of lines) {
    if (commandList.length + line.length + 1 > MAX_DESCRIPTION) break;
    commandList += `${line}\n`;
    shown++;
  }
  if (shown < lines.length) commandList += `╰ …and ${lines.length - shown} more`;
  commandList = commandList.trimEnd() || '╰ No commands in this category yet';

  return new EmbedBuilder()
    .setColor(config.color)
    .setAuthor({
      name: `${config.label} Commands`,
      iconURL: client.user.displayAvatarURL()
    })
    .setDescription(
      `${config.emoji} **${config.label}**\n` +
      `╰ ${config.description}\n\n` +
      `<:u_text:1295794104306892822> **Commands**\n` +
      `${commandList}`
    )
    .setFooter({
      text: `${lines.length} commands  •  ULTRON`,
      iconURL: client.user.displayAvatarURL()
    })
    .setTimestamp();
}

// The dropdown menu
function buildSelectMenu(commands, currentCategory = null) {
  const options = Object.entries(getCategories(commands)).map(([key, config]) =>
    new StringSelectMenuOptionBuilder()
      .setLabel(config.label)
      .setValue(key)
      .setDescription(config.description)
      .setEmoji(config.emoji)  // icon next to each category in the dropdown
      .setDefault(key === currentCategory)  // highlight currently selected
  );

  return new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId('help_category')
      .setPlaceholder('📂 Select a category')
      .addOptions(options.slice(0, 25))  // Discord allows max 25 options
  );
}

// The link buttons row
function buildButtons() {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setLabel('Support Server')
      .setEmoji('<a:u_rainbow_heart:860472677662720020>')
      .setStyle(ButtonStyle.Link)
      .setURL('https://discord.gg/cDvGwgkNdw'),  // replace with your server invite

    new ButtonBuilder()
      .setLabel('Invite ULTRON')
      .setEmoji('<a:U_music:864336300614090752>')
      .setStyle(ButtonStyle.Link)
      .setURL(`https://discord.com/oauth2/authorize?client_id=782555605076279316&permissions=8&scope=bot%20applications.commands`)  // replace YOUR_CLIENT_ID
  );
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('help')
    .setDescription('Shows all available commands and bot info'),

  async execute(interaction) {
    const { client, client: { commands } } = interaction;

    // Send the home embed with dropdown + buttons
    const response = await interaction.reply({
      embeds: [buildHomeEmbed(client, commands)],
      components: [buildSelectMenu(commands), buildButtons()],
      withResponse: true  // replaces the deprecated fetchReply option
    });

    // Create a collector — listens for dropdown interactions for 60 seconds
    const collector = response.resource.message.createMessageComponentCollector({
      componentType: ComponentType.StringSelect,
      time: 60_000  // 60 seconds before dropdown stops working
    });

    collector.on('collect', async i => {
      // Only the original user can use the dropdown
      if (i.user.id !== interaction.user.id) {
        return i.reply({
          content: '<a:u_cross:857132215115448350> This help menu belongs to someone else!',
          flags: MessageFlags.Ephemeral
        });
      }

      const selected = i.values[0];  // the category they picked

      // Update the embed + keep dropdown with new selection highlighted
      await i.update({
        embeds: [buildCategoryEmbed(client, selected, commands)],
        components: [buildSelectMenu(commands, selected), buildButtons()]
      });
    });

    // When collector expires — disable the dropdown
    collector.on('end', async () => {
      const disabledMenu = new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId('help_category_disabled')
          .setPlaceholder('📂 Session expired — run /help again')
          .setDisabled(true)
          .addOptions(
            new StringSelectMenuOptionBuilder()
              .setLabel('Expired')
              .setValue('expired')
          )
      );

      await interaction.editReply({
        components: [disabledMenu, buildButtons()]
      }).catch(() => {});  // silently fail if message was deleted
    });
  }
};