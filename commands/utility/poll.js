// commands/utility/poll.js
const { SlashCommandBuilder, InteractionContextType } = require('discord.js');
const { embeds } = require('../../utils/theme');
const { E } = require('../../utils/emojis');

const NUMBERS = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣'];

module.exports = {
  data: (() => {
    const b = new SlashCommandBuilder().setName('poll').setDescription('Start a poll with up to 5 options').setContexts(InteractionContextType.Guild)
      .addStringOption((o) => o.setName('question').setDescription('What are you asking?').setRequired(true).setMaxLength(200))
      .addStringOption((o) => o.setName('option1').setDescription('First option').setRequired(true).setMaxLength(80))
      .addStringOption((o) => o.setName('option2').setDescription('Second option').setRequired(true).setMaxLength(80));
    for (let i = 3; i <= 5; i++) b.addStringOption((o) => o.setName(`option${i}`).setDescription(`Option ${i}`).setMaxLength(80));
    return b;
  })(),
  async execute(interaction) {
    const options = [1, 2, 3, 4, 5].map((i) => interaction.options.getString(`option${i}`)).filter(Boolean);
    const lines = options.map((text, i) => `${NUMBERS[i]}  ${text}`);
    const embed = embeds
      .primary(`**${interaction.options.getString('question', true)}**\n\n${lines.join('\n')}`, `${E.stats} Poll`)
      .setFooter({ text: `Started by ${interaction.user.username}  •  React to vote` });
    const response = await interaction.reply({ embeds: [embed], withResponse: true, allowedMentions: { parse: [] } });
    const message = response.resource.message;
    for (let i = 0; i < options.length; i++) await message.react(NUMBERS[i]).catch(() => {});
  },
};
