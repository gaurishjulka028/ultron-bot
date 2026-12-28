// utils/layout.js
// Small helpers so every ULTRON embed is laid out the same way:
//   one emoji on each section heading, plain values underneath.
//
//   <emoji> **Heading**
//   ╰ Label `value`  •  Label `value`

const SEP = '  •  ';

// tag('Servers', 307) -> Servers `307`
const tag = (label, value) => `${label} \`${value}\``;

// section(E.stats, 'Overview', [line, line]) -> heading plus indented lines
function section(emoji, heading, lines) {
  const body = lines.map((l) => (l.startsWith('╰') ? l : `╰ ${l}`)).join('\n');
  return `${emoji} **${heading}**\n${body}`;
}

// Joins sections with a blank line between them.
const blocks = (...sections) => sections.filter(Boolean).join('\n\n');

module.exports = { SEP, tag, section, blocks };
