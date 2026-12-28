const { Events } = require('discord.js');

module.exports = {
  name: Events.ClientReady,
  once: true,

  async execute(client) {
    console.log(`\n---------------------------------`);
    console.log(`✅ Logged in as ${client.user.tag}`);
    console.log(`📡 Serving ${client.guilds.cache.size} servers`);
    console.log(`🔧 Commands loaded: ${client.commands.size}`);
    console.log(`---------------------------------\n`);

    // ✅ Init Lavalink AFTER bot is ready — very important
    await client.lavalink.init({ id: client.user.id, username: client.user.username });
    console.log('[LAVALINK] ✅ Manager initialized');
  }
};