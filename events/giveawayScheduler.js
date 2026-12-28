// events/giveawayScheduler.js
// Starts the timer that ends giveaways when their time is up. Runs once, when
// the bot has finished connecting.

const { Events } = require('discord.js');
const { startScheduler } = require('../utils/giveaways');

module.exports = {
  name: Events.ClientReady,
  once: true,
  execute(client) {
    startScheduler(client);
    console.log('[GIVEAWAY] ✅ Scheduler started');
  },
};
