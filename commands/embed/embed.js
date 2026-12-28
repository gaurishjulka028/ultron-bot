// commands/embed/embed.js
const { SlashCommandBuilder, PermissionFlagsBits, InteractionContextType, ChannelType, MessageFlags } = require('discord.js');
const { embeds } = require('../../utils/theme');
const { E } = require('../../utils/emojis');
const { deny } = require('../../utils/moderation');

const isUrl = (s) => /^https?:\/\/\S+$/i.test(s);

module.exports = {
  data: new SlashCommandBuilder()
    .setName('embed')
    .setDescription('Send a custom embed message')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .setContexts(InteractionContextType.Guild)
    .addStringOption((o) => o.setName('title').setDescription('Embed title').setMaxLength(256))
    .addStringOption((o) => o.setName('description').setDescription('Embed text (use \\n for a new line)').setMaxLength(2000))
    .addStringOption((o) => o.setName('color').setDescription('Hex color like #FF5500 (default: ULTRON cyan)').setMaxLength(7))
    .addStringOption((o) => o.setName('image').setDescription('Large image URL'))
    .addStringOption((o) => o.setName('thumbnail').setDescription('Small image URL'))
    .addStringOption((o) => o.setName('footer').setDescription('Footer text').setMaxLength(200))
    .addChannelOption((o) => o.setName('channel').setDescription('Where to send it (default: this channel)').addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)),

  async execute(interaction) {
    const get = (k) => interaction.options.getString(k);
    const title = get('title');
    const description = get('description')?.replace(/\\n/g, '\n');
    const color = get('color');
    const image = get('image');
    const thumbnail = get('thumbnail');
    const footer = get('footer');
    const channel = interaction.options.getChannel('channel') ?? interaction.channel;

    if (!title && !description) return deny(interaction, 'Give the embed a title or a description.');
    if (color && !/^#?[0-9a-f]{6}$/i.test(color)) return deny(interaction, 'Color must be a hex code like `#FF5500`.');
    if ((image && !isUrl(image)) || (thumbnail && !isUrl(thumbnail))) return deny(interaction, 'Image links must start with `http://` or `https://`.');
    if (!channel.permissionsFor(interaction.guild.members.me)?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks])) {
      return deny(interaction, `I need **View Channel**, **Send Messages** and **Embed Links** in ${channel}.`);
    }

    const embed = embeds.primary(description, title);
    if (color) embed.setColor(parseInt(color.replace('#', ''), 16));
    if (image) embed.setImage(image);
    if (thumbnail) embed.setThumbnail(thumbnail);
    if (footer) embed.setFooter({ text: footer });

    await channel.send({ embeds: [embed], allowedMentions: { parse: [] } });
    await interaction.reply({ embeds: [embeds.success(`${E.tick} Embed sent to ${channel}.`)], flags: MessageFlags.Ephemeral });
  },
};
