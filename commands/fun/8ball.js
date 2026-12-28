// commands/fun/8ball.js
const { SlashCommandBuilder } = require('discord.js');
const { embeds } = require('../../utils/theme');
const { E } = require('../../utils/emojis');

const ANSWERS = [
  'It is certain.', 'Without a doubt.', 'Yes, definitely.', 'You may rely on it.', 'Most likely.', 'Signs point to yes.',
  'Reply hazy, try again.', 'Ask again later.', 'Better not tell you now.', 'Cannot predict now.',
  "Don't count on it.", 'My reply is no.', 'Very doubtful.', 'Outlook not so good.',
];

module.exports = {
  data: new SlashCommandBuilder()
    .setName('8ball')
    .setDescription('Ask the magic 8-ball a question')
    .addStringOption((o) => o.setName('question').setDescription('Your question').setRequired(true).setMaxLength(200)),
  async execute(interaction) {
    const question = interaction.options.getString('question', true);
    const answer = ANSWERS[Math.floor(Math.random() * ANSWERS.length)];
    await interaction.reply({ embeds: [embeds.primary(`╰ Question ${question}\n╰ Answer **${answer}**`, `${E.fun} Magic 8-ball`)], allowedMentions: { parse: [] } });
  },
};
