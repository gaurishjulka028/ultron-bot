// commands/utility/emojis.js
// Lists every custom emoji in this server (or uploaded to the bot) with its
// full code, e.g.  <a:u_mod:1295661320716161054>
// You can copy that code straight into your bot's source files.
// "a" in the code = animated. No Nitro needed: the bot reads the IDs for you.

const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  InteractionContextType,
  MessageFlags,
} = require('discord.js');

// Discord messages are limited to 2000 characters, so split long lists.
function chunk(lines, max = 1900) {
  const parts = [];
  let current = '';
  for (const line of lines) {
    if (current.length + line.length + 1 > max) {
      parts.push(current);
      current = '';
    }
    current += `${line}\n`;
  }
  if (current) parts.push(current);
  return parts;
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('emojis')
    .setDescription('List custom emoji codes (for developers).')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .setContexts(InteractionContextType.Guild)
    .addStringOption((option) =>
      option
        .setName('source')
        .setDescription('Where to read emojis from (default: this server)')
        .addChoices(
          { name: 'This server', value: 'server' },
          { name: "Bot's own emojis (Developer Portal)", value: 'application' }
        )
    ),

  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const source = interaction.options.getString('source') || 'server';
    let emojis;

    if (source === 'application') {
      try {
        const fetched = await interaction.client.application.emojis.fetch();
        emojis = [...fetched.values()];
      } catch (error) {
        return interaction.editReply('Could not read the bot\'s own emojis: ' + error.message);
      }
    } else {
      const fetched = await interaction.guild.emojis.fetch();
      emojis = [...fetched.values()];
    }

    if (emojis.length === 0) return interaction.editReply('No custom emojis found there.');

    // Animated first, then by name.
    emojis.sort((a, b) => Number(b.animated) - Number(a.animated) || a.name.localeCompare(b.name));

    // The code (<a:name:id>) is wrapped in backticks so Discord shows the raw
    // text instead of drawing the emoji. The drawn emoji is shown next to it.
    const lines = emojis.map((e) => `${e.toString()}  \`${e.toString()}\``);
    const parts = chunk(lines);

    await interaction.editReply({ content: `**${emojis.length} emojis found**\n${parts[0]}` });
    for (const part of parts.slice(1)) {
      await interaction.followUp({ content: part, flags: MessageFlags.Ephemeral });
    }
  },
};
