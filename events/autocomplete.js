// events/autocomplete.js
// Answers "as you type" suggestions for any command that defines an
// autocomplete(interaction) function (/unban, /giveaway, ...).
// Kept separate so interactionCreate.js does not need to change.

const { Events } = require('discord.js');

module.exports = {
  name: Events.InteractionCreate,
  once: false,
  async execute(interaction, client) {
    if (!interaction.isAutocomplete()) return;
    const command = client.commands.get(interaction.commandName);
    if (!command || typeof command.autocomplete !== 'function') return;

    try {
      await command.autocomplete(interaction);
    } catch (error) {
      // Suggestions are optional; never let a failure here crash the bot.
      console.warn(`[AUTOCOMPLETE] /${interaction.commandName}:`, error.message);
    }
  },
};
