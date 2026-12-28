// utils/theme.js
// One place that defines how every ULTRON embed looks.
// Why: when colors/footers are copy-pasted into each command, changing the look
// means editing 20 files. Now you change it here once.

const { EmbedBuilder } = require('discord.js');

const COLORS = {
  primary: 0x00ffff, // ULTRON cyan
  success: 0x00ffff, // all embeds use ULTRON cyan; the emoji shows success/error
  warning: 0x00ffff,
  error: 0x00ffff,
};

// Status emojis come from utils/emojis.js (ULTRON's custom animated set).
const { E } = require('./emojis');
const EMOJI = {
  success: E.tick,
  error: E.cross,
  warning: E.warning,
  info: E.info,
  loading: E.loading,
};

const FOOTER_TEXT = 'ULTRON';

function base(color) {
  return new EmbedBuilder().setColor(color).setFooter({ text: FOOTER_TEXT }).setTimestamp();
}

function withText(embed, description, title) {
  if (title) embed.setTitle(title);
  if (description) embed.setDescription(description);
  return embed;
}

// Usage: embeds.success('Done!'), embeds.error('Nope', 'Title')
const embeds = {
  primary: (description, title) => withText(base(COLORS.primary), description, title),
  success: (description, title) => withText(base(COLORS.success), description, title),
  warning: (description, title) => withText(base(COLORS.warning), description, title),
  error: (description, title) => withText(base(COLORS.error), description, title),
};

module.exports = { COLORS, EMOJI, FOOTER_TEXT, embeds };
