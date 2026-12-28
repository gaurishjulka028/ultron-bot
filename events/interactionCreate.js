// events/interactionCreate.js
// Runs slash commands. Replaces your current file, keeping the same contract
// (name / once / execute(interaction, client)) so your event loader still works.
// buttonHandler.js keeps handling buttons separately, as before.

const { Events } = require('discord.js');
const { respondWithError } = require('../utils/errors');

module.exports = {
  name: Events.InteractionCreate,
  once: false,
  async execute(interaction, client) {
    if (!interaction.isChatInputCommand()) return;

    const command = client.commands.get(interaction.commandName);
    if (!command) {
      console.warn(`[COMMAND] ⚠️ No handler for /${interaction.commandName}`);
      return respondWithError(interaction, new Error('Unknown command'));
    }

    try {
      await command.execute(interaction, client);
    } catch (error) {
      // Full details stay in your console; the user only sees a friendly embed.
      console.error(`[COMMAND] ❌ /${interaction.commandName} failed:`, error);
      await respondWithError(interaction, error);
    }
  },
};
