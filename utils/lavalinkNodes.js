// Read Lavalink connection details from environment variables, not source code.
function getLavalinkNodes(env = process.env) {
  const nodes = [];
  if (env.LAVALINK_PASSWORD) {
    nodes.push({
      host: env.LAVALINK_HOST || 'localhost',
      port: Number(env.LAVALINK_PORT || 2333),
      authorization: env.LAVALINK_PASSWORD,
      id: 'ultron-local',
      secure: env.LAVALINK_SECURE === 'true',
    });
  }
  if (env.USE_PUBLIC_NODES === 'true' &&
      env.LAVALINK_PUBLIC_HOST && env.LAVALINK_PUBLIC_PASSWORD) {
    nodes.push({
      host: env.LAVALINK_PUBLIC_HOST,
      port: Number(env.LAVALINK_PUBLIC_PORT || 443),
      authorization: env.LAVALINK_PUBLIC_PASSWORD,
      id: 'ultron-public-fallback',
      secure: env.LAVALINK_PUBLIC_SECURE !== 'false',
    });
  }
  return nodes;
}

module.exports = { getLavalinkNodes };
