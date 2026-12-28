// diagnose-lavalink.js
// Asks each Lavalink node directly (no Discord, no bot) to load a search on
// every source and prints exactly what each one answers, including the real
// error cause. This shows WHICH node and WHICH source fails, and why.
//
// Run from your bot folder:
//   node diagnose-lavalink.js
//   node diagnose-lavalink.js "alone marshmello"
//   node diagnose-lavalink.js "https://some-site.com/song.mp3"   (tests a direct link)
//
// Needs Node 18+ (built-in fetch). Your own node is read from .env
// (LAVALINK_PASSWORD must be set, not commented out) and optional fallback nodes
// are read from the same environment configuration as app.js.

require('dotenv').config();

const query = process.argv.slice(2).join(' ') || 'alone marshmello';

// ----- nodes to test --------------------------------------------------------
const { getLavalinkNodes } = require('./utils/lavalinkNodes');
const NODES = getLavalinkNodes().map(node => ({
  id: node.id,
  host: node.host,
  port: node.port,
  password: node.authorization,
  secure: node.secure,
}));

// ----- which sources to try -------------------------------------------------
const isUrl = /^https?:\/\//i.test(query);
const IDENTIFIERS = isUrl
  ? [query]
  : [`scsearch:${query}`, `ytmsearch:${query}`, `ytsearch:${query}`];

// ----- helpers --------------------------------------------------------------
async function call(node, path) {
  const url = `${node.secure ? 'https' : 'http'}://${node.host}:${node.port}${path}`;
  const started = Date.now();
  try {
    const response = await fetch(url, {
      headers: { Authorization: node.password },
      signal: AbortSignal.timeout(20_000),
    });
    const text = await response.text();
    let body;
    try { body = JSON.parse(text); } catch { body = text; }
    return { ok: response.ok, status: response.status, body, ms: Date.now() - started };
  } catch (error) {
    return { ok: false, status: 0, body: null, error: error.cause?.code || error.message, ms: Date.now() - started };
  }
}

// Turns known error texts into a plain explanation.
function explain(text) {
  const t = String(text || '');
  if (/Did not detect any supported formats/i.test(t)) {
    return 'SoundCloud only offers audio formats this Lavaplayer version cannot read. Not fixable by config; needs a Lavaplayer update.';
  }
  if (/sign in to confirm|not a bot|LOGIN_REQUIRED/i.test(t)) return 'YouTube is asking this IP to sign in (bot check).';
  if (/sig function|cipher|signature/i.test(t)) return 'YouTube signature decoding failed (needs a cipher server or plugin update).';
  if (/403/.test(t)) return 'The source refused the request (HTTP 403).';
  if (/429/.test(t)) return 'Rate limited by the source (HTTP 429).';
  if (/This video is not available|unavailable/i.test(t)) return 'The video is unavailable (region or removed).';
  return null;
}

function firstLines(text, count = 6) {
  return String(text || '').split('\n').slice(0, count).map((l) => '      ' + l.trim()).join('\n');
}

// ----- run ------------------------------------------------------------------
(async () => {
  if (NODES.length === 0) {
    console.log('No nodes found. Set LAVALINK_PASSWORD in .env (not commented out) and make sure app.js has a publicNodes list.');
    return;
  }

  for (const node of NODES) {
    console.log(`\n==================== ${node.id} (${node.host}:${node.port}) ====================`);

    const info = await call(node, '/v4/info');
    if (!info.ok) {
      console.log(`Could not reach node: ${info.error || 'HTTP ' + info.status}`);
      if (info.status === 401) console.log('  -> Wrong password for this node.');
      continue;
    }
    const i = info.body;
    console.log(`Lavalink ${i.version?.semver} | JVM ${i.jvm} | Lavaplayer ${i.lavaplayer}`);
    console.log(`Sources : ${(i.sourceManagers || []).join(', ') || '(none)'}`);
    console.log(`Plugins : ${(i.plugins || []).map((p) => `${p.name} ${p.version}`).join(', ') || '(none)'}`);

    for (const identifier of IDENTIFIERS) {
      const result = await call(node, `/v4/loadtracks?identifier=${encodeURIComponent(identifier)}&trace=true`);
      const label = identifier.length > 55 ? identifier.slice(0, 55) + '...' : identifier;

      if (result.status === 0) {
        console.log(`\n  [${label}]  request failed: ${result.error}`);
        continue;
      }
      const data = result.body;
      const type = data?.loadType;

      if (type === 'search' || type === 'track' || type === 'playlist') {
        const count = type === 'search' ? data.data.length : type === 'playlist' ? data.data.tracks.length : 1;
        const first = type === 'search' ? data.data[0] : type === 'playlist' ? data.data.tracks[0] : data.data;
        console.log(`\n  [${label}]  OK  ${type}, ${count} result(s), ${result.ms} ms`);
        if (first) console.log(`      first: ${first.info.title} by ${first.info.author} (source: ${first.info.sourceName})`);
      } else if (type === 'empty') {
        console.log(`\n  [${label}]  EMPTY  the source returned nothing for this search`);
      } else if (type === 'error') {
        const e = data.data || {};
        console.log(`\n  [${label}]  ERROR  severity ${e.severity}`);
        console.log(`      message: ${e.message}`);
        if (e.cause) console.log(`      cause  : ${e.cause}`);
        const why = explain(`${e.message} ${e.cause} ${e.causeStackTrace || ''}`);
        if (why) console.log(`      meaning: ${why}`);
        if (e.causeStackTrace) console.log('      where  :\n' + firstLines(e.causeStackTrace, 4));
      } else {
        console.log(`\n  [${label}]  unexpected answer (HTTP ${result.status}): ${JSON.stringify(data).slice(0, 300)}`);
      }
    }
  }
  console.log('\nDone.');
})();