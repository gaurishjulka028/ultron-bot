// commands/information/serverinfo.js
const { SlashCommandBuilder, InteractionContextType, ChannelType } = require('discord.js');
const { embeds } = require('../../utils/theme');
const { E } = require('../../utils/emojis');
const { SEP, tag, section, blocks } = require('../../utils/layout');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('serverinfo')
    .setDescription('Show information about this server.')
    .setContexts(InteractionContextType.Guild),

  async execute(interaction) {
    const guild = interaction.guild;
    const owner = await guild.fetchOwner().catch(() => null);
    const created = Math.floor(guild.createdTimestamp / 1000);

    const channels = guild.channels.cache;
    const text = channels.filter((c) => c.type === ChannelType.GuildText || c.type === ChannelType.GuildAnnouncement).size;
    const voice = channels.filter((c) => c.type === ChannelType.GuildVoice || c.type === ChannelType.GuildStageVoice).size;
    const categories = channels.filter((c) => c.type === ChannelType.GuildCategory).size;

    const description = blocks(
      guild.description,
      section(E.mod, 'Overview', [
        `Owner <@${owner ? owner.id : guild.ownerId}>`,
        [tag('Members', guild.memberCount.toLocaleString()), `${tag('Boosts', guild.premiumSubscriptionCount || 0)} (Tier ${guild.premiumTier})`].join(SEP),
        `Created <t:${created}:D> (<t:${created}:R>)`,
      ]),
      section(E.commands, 'Structure', [
        [tag('Text', text), tag('Voice', voice), tag('Categories', categories)].join(SEP),
        [tag('Roles', guild.roles.cache.size - 1), tag('Emojis', guild.emojis.cache.size)].join(SEP),
      ])
    );

    const embed = embeds
      .primary(description, guild.name)
      .setThumbnail(guild.iconURL({ size: 256 }))
      .setFooter({ text: `ID: ${guild.id}  •  ULTRON` });

    const banner = guild.bannerURL({ size: 1024 });
    if (banner) embed.setImage(banner);

    await interaction.reply({ embeds: [embed], allowedMentions: { parse: [] } });
  },
};
