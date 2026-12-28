// commands/stats/membercount.js
const { SlashCommandBuilder, InteractionContextType, ChannelType } = require('discord.js');
const { embeds } = require('../../utils/theme');
const { E } = require('../../utils/emojis');
const { section, blocks, tag } = require('../../utils/layout');

module.exports = {
  data: new SlashCommandBuilder().setName('membercount').setDescription("Show this server's member count and key numbers").setContexts(InteractionContextType.Guild),
  async execute(interaction) {
    const g = interaction.guild;
    const channels = g.channels.cache;
    const text = channels.filter((c) => c.type === ChannelType.GuildText || c.type === ChannelType.GuildAnnouncement).size;
    const voice = channels.filter((c) => c.type === ChannelType.GuildVoice || c.type === ChannelType.GuildStageVoice).size;

    const description = blocks(
      section(E.stats, 'Members', [tag('Total', g.memberCount.toLocaleString())]),
      section(E.config, 'Structure', [`${tag('Text', text)}  •  ${tag('Voice', voice)}`, `${tag('Roles', g.roles.cache.size - 1)}  •  ${tag('Emojis', g.emojis.cache.size)}`]),
      section(E.sparkle, 'Boosts', [`${tag('Level', g.premiumTier)}  •  ${tag('Boosts', g.premiumSubscriptionCount ?? 0)}`])
    );
    const embed = embeds.primary(description, g.name).setThumbnail(g.iconURL({ size: 256 }));
    await interaction.reply({ embeds: [embed] });
  },
};
