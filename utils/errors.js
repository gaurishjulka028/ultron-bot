// utils/errors.js
// Central place for turning errors into friendly messages.
// Why: users should never see raw error text (it can leak internals and looks
// unpolished). Details go to your console; users get a clean embed.

const { MessageFlags } = require('discord.js');
const { embeds, EMOJI } = require('./theme');

// 10062 = Unknown interaction (took longer than 3s to respond)
// 40060 = Interaction already acknowledged
// In both cases Discord will not let us reply, so we only log.
const UNREPLYABLE_CODES = new Set([10062, 40060]);

function friendlyMessage(error) {
  switch (error && error.code) {
    case 50013:
      return "I don't have permission to do that. Check my role position and permissions.";
    case 50001:
      return "I can't access that channel or resource.";
    default:
      return 'Something went wrong on my end. Please try again in a moment.';
  }
}

// Sends the error embed in whichever way the interaction state allows:
//   - deferred but not yet answered -> edit the "thinking..." message
//   - already answered              -> private follow-up
//   - untouched                     -> private reply
async function respondWithError(interaction, error) {
  if (error && UNREPLYABLE_CODES.has(error.code)) return;

  const embed = embeds.error(`${EMOJI.error} ${friendlyMessage(error)}`);

  try {
    if (interaction.deferred && !interaction.replied) {
      await interaction.editReply({ embeds: [embed], components: [] });
    } else if (interaction.replied) {
      await interaction.followUp({ embeds: [embed], flags: MessageFlags.Ephemeral });
    } else {
      await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
    }
  } catch (sendError) {
    console.error('[ERROR] Could not deliver error message:', sendError.message);
  }
}

module.exports = { friendlyMessage, respondWithError };
