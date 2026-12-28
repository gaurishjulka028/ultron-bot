// utils/emojis.js
// ULTRON's custom emojis, in ONE place. Use them anywhere:
//   const { E } = require('../utils/emojis');   // path depends on the file's folder
//   `${E.tick} Done!`
// Format: <a:name:id> = animated, <:name:id> = static.
// Run /emojis to see the full list and add more here.

const E = {
  // --- Status ---------------------------------------------------------
  tick: '<a:u_Tick:854360546157002792>',          // success (green)
  tickPurple: '<a:U_tick:839786334070505482>',
  cross: '<a:u_cross:857132215115448350>',        // error (red)
  error: '<a:U_error:834754299946074132>',
  warning: '<a:u_exlamation:883217519668756490>',
  info: '<a:u_information:858944133715591178>',
  loading: '<a:u_loading:839809611334549544>',
  duration: '<a:u_duration:1296072654243237910>',
  exit: '<a:u_exit:1295712402112774236>',
  ping: '<a:u_apiping:1487362716078313492>',
  online: '<:online:863306567784857620>',     // static green dot

  // --- Categories -----------------------------------------------------
  mod: '<a:u_mod:1295661320716161054>',
  music: '<a:U_music:864336300614090752>',
  music2: '<a:u_music2:858946090341761054>',
  settings: '<a:u_settings:842329097741139998>',
  config: '<a:u_config:877484364223615037>',
  commands: '<a:u_commands:1295657666680586332>',
  stats: '<a:u_stats:879666932159225856>',
  giveaways: '<a:u_giveaways:854403282989613116>',
  fun: '<a:u_fun:864336257143799879>',
  special: '<a:u_special:864344327575568394>',
  dj: '<a:U_dj:839786428144812042>',
  sing: '<a:u_sing:839811429707808808>',
  skip: '<a:U_skip:834754242186313749>',
  muted: '<a:u_muted:1295776002294939760>',
  ban: '<a:u_blobban:1295662781013426186>',
  text: '<:u_text:1295794104306892822>',

  // --- Decoration -----------------------------------------------------
  heart: '<a:u_rainbow_heart:860472677662720020>',
  party: '<a:u_party:854362082374975530>',
  tada: '<a:u_tada:871700438506934302>',
  bombtada: '<a:u_bombtada:871639093430337599>',
  giveaway: '<a:u_giveaways:854403282989613116>',
  crown: '<a:crown1:851760924918022185>',
  happy: '<a:u_happy:885524186859204618>',
  winner: '<a:u_winner:879605074807107594>',
  gift: '<a:u_WumpusGift:871701775219064853>',
  hype: '<a:u_wumpushype:871960181892841473>',
  sparkle: '<a:u_sparkysparks:871639646369644634>',
  star: '<a:u_bluestar:864336383309119498>',
  diamond: '<a:u_diamond:858945660296101908>',
  lightning: '<a:u_lightning:1295780042756067491>',
  moon: '<a:u_moon:864093199252979732>',
  dance: '<a:u_dance:1491391108666884237>',
  logo: '<a:ULTRON1:886936949804400711>',
};

// <a:name:id> -> the emoji's image URL, so an emoji can be used as an embed thumbnail.
function emojiUrl(code, size = 128) {
  const match = /^<(a?):\w+:(\d+)>$/.exec(code);
  return match ? `https://cdn.discordapp.com/emojis/${match[2]}.${match[1] ? 'gif' : 'png'}?size=${size}` : null;
}

module.exports = { E, emojiUrl };
