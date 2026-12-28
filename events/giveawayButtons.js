// events/giveawayButtons.js
// Handles the "Enter giveaway" and "Leave giveaway" buttons. Every giveaway
// button has a customId starting with "giveaway:", so this never touches your
// other buttons (music controls and so on).

const { Events, MessageFlags } = require('discord.js');
const { handleButton } = require('../utils/giveaways');
const { embeds, EMOJI } = require('../utils/theme');

module.exports = {
  name: Events.InteractionCreate,
  once: false,
  async execute(interaction, client) {
    if (!interaction.isButton() || !interaction.customId.startsWith('giveaway:')) return;
    if (interaction.customId.startsWith('giveaway:ended:')) return; // disabled button, nothing to do

    try {
      await handleButton(interaction, client);
    } catch (error) {
      console.error('[GIVEAWAY] Button failed:', error);
      const payload = { embeds: [embeds.error(`${EMOJI.error} Something went wrong. Please try again.`)], flags: MessageFlags.Ephemeral };
      if (interaction.replied || interaction.deferred) await interaction.followUp(payload).catch(() => {});
      else await interaction.reply(payload).catch(() => {});
    }
  },
};
