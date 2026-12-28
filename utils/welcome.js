// utils/welcome.js
// Builds the welcome message. Shared by the guildMemberAdd event (real joins)
// and /setup test (preview), so both always look identical.

const { EmbedBuilder } = require('discord.js');

const { E } = require('./emojis');

const DEFAULT_WELCOME =
  'Welcome to **{server}**, {user}! We\'re glad to have you here.\nYou are member **#{membercount}**.';

// Replaces the placeholders an admin can use in their message.
function formatWelcome(template, member) {
  return (template || DEFAULT_WELCOME)
    .split('{user}').join(`<@${member.id}>`)
    .split('{username}').join(member.user.username)
    .split('{server}').join(member.guild.name)
    .split('{membercount}').join(String(member.guild.memberCount));
}

// Returns message options you can pass straight to channel.send() / reply().
// Mentions inside embeds are shown highlighted but never ping anyone, so an
// admin-written template cannot be abused to ping @everyone.
function buildWelcomeMessage(member, template) {
  const guild = member.guild;
  const createdTs = Math.floor(member.user.createdTimestamp / 1000);
  const joinedTs = Math.floor((member.joinedTimestamp || Date.now()) / 1000);

  const embed = new EmbedBuilder()
    .setColor('#00FFFF')
    .setAuthor({
      name: `Welcome to ${guild.name}`,
      iconURL: guild.iconURL() || member.client.user.displayAvatarURL(),
    })
    .setTitle(`${E.heart} A new member has arrived! ${E.heart}`)
    .setDescription(
      `${formatWelcome(template, member)}\n\n` +
        `${E.happy} **Member**\n╰ ${member.user.username}\n\n` +
        `${E.duration} **Account created**\n╰ <t:${createdTs}:D> (<t:${createdTs}:R>)\n\n` +
        `${E.tada} **Joined**\n╰ <t:${joinedTs}:R>\n​`
    )
    .setThumbnail(member.displayAvatarURL({ size: 256 }))
    .setFooter({
      text: `Member #${guild.memberCount}  •  ULTRON`,
      iconURL: member.client.user.displayAvatarURL(),
    })
    .setTimestamp();

  return { embeds: [embed] };
}

module.exports = { DEFAULT_WELCOME, formatWelcome, buildWelcomeMessage };
