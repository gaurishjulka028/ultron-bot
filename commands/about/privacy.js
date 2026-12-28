// commands/about/privacy.js
// Shows what data ULTRON handles, with links to the full policy and terms.
const { SlashCommandBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { embeds } = require('../../utils/theme');
const { E } = require('../../utils/emojis');
const { section, blocks } = require('../../utils/layout');

const BASE = 'https://gaurishjulka028.github.io/ultron-bot-legal/';

module.exports = {
  data: new SlashCommandBuilder().setName('privacy').setDescription("See what data ULTRON stores and read the privacy policy"),
  async execute(interaction) {
    const description = blocks(
      section(E.info, 'Stored', [
        'Server settings (welcome, auto-role and log channel IDs)',
        'Warnings (member, moderator, reason, time)',
        'AutoMod settings (rules, word lists, exemptions)',
        'Giveaways (entrant user IDs)',
      ]),
      section(E.tick, 'Not collected', ['Saved message text (AutoMod reads messages in memory only)', 'DMs', 'Online status or activity', 'Emails or payment details']),
      section(E.settings, 'Your choices', ['Admins can remove data with `/setup disable` and `/clearwarns`', 'Ask for full deletion in the support server']),
    );
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setLabel('Privacy Policy').setStyle(ButtonStyle.Link).setURL(`${BASE}#privacy`),
      new ButtonBuilder().setLabel('Terms of Service').setStyle(ButtonStyle.Link).setURL(`${BASE}#terms`),
      new ButtonBuilder().setLabel('Support server').setStyle(ButtonStyle.Link).setURL('https://discord.gg/cDvGwgkNdw'),
    );
    await interaction.reply({ embeds: [embeds.primary(description, `${E.mod} Privacy`)], components: [row] });
  },
};
