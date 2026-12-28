// utils/automod.js
// Everything AutoMod needs: settings storage, the word/domain lists, the rule
// checks, and spam tracking.
//
// Only the check results matter; message text is read in memory to decide
// whether a rule was broken and is never saved by this file.

const { db } = require('./db');

db.exec(`
  CREATE TABLE IF NOT EXISTS automod_settings (
    guild_id          TEXT PRIMARY KEY,
    badwords          INTEGER NOT NULL DEFAULT 0,
    links             INTEGER NOT NULL DEFAULT 0,
    invites           INTEGER NOT NULL DEFAULT 0,
    caps              INTEGER NOT NULL DEFAULT 0,
    mentions          INTEGER NOT NULL DEFAULT 0,
    spam              INTEGER NOT NULL DEFAULT 0,
    action            TEXT    NOT NULL DEFAULT 'warn',
    exempt_channels   TEXT    NOT NULL DEFAULT '[]',
    exempt_roles      TEXT    NOT NULL DEFAULT '[]'
  );
  CREATE TABLE IF NOT EXISTS automod_entries (
    guild_id TEXT NOT NULL,
    kind     TEXT NOT NULL,   -- 'word' or 'domain'
    value    TEXT NOT NULL,
    PRIMARY KEY (guild_id, kind, value)
  );
`);

const MODULES = {
  badwords: 'Blocked words',
  links: 'Links',
  invites: 'Discord invites',
  caps: 'Excessive caps',
  mentions: 'Mass mentions',
  spam: 'Spam',
};
const ACTIONS = { delete: 'Delete only', warn: 'Delete and warn', timeout: 'Delete and timeout (10 min)' };
const LIMITS = { word: 200, domain: 50, exempt: 25 };
const MAX_MENTIONS = 5;
const TIMEOUT_MS = 10 * 60 * 1000;

const DEFAULT_DOMAINS = ['tenor.com', 'giphy.com'];

// ---------------------------------------------------------------- settings
const q = {
  get: db.prepare('SELECT * FROM automod_settings WHERE guild_id = ?'),
  ensure: db.prepare('INSERT OR IGNORE INTO automod_settings (guild_id) VALUES (?)'),
  entries: db.prepare('SELECT value FROM automod_entries WHERE guild_id = ? AND kind = ? ORDER BY value'),
  addEntry: db.prepare('INSERT OR IGNORE INTO automod_entries (guild_id, kind, value) VALUES (?, ?, ?)'),
  delEntry: db.prepare('DELETE FROM automod_entries WHERE guild_id = ? AND kind = ? AND value = ?'),
  count: db.prepare('SELECT COUNT(*) AS n FROM automod_entries WHERE guild_id = ? AND kind = ?'),
};

const cache = new Map(); // guildId -> { settings, matcher, domains }

function load(guildId) {
  let entry = cache.get(guildId);
  if (!entry) {
    const row = q.get.get(guildId) ?? {
      guild_id: guildId, badwords: 0, links: 0, invites: 0, caps: 0, mentions: 0, spam: 0,
      action: 'warn', exempt_channels: '[]', exempt_roles: '[]',
    };
    const settings = { ...row, exempt_channels: JSON.parse(row.exempt_channels), exempt_roles: JSON.parse(row.exempt_roles) };
    entry = { settings, words: null, domains: null };
    cache.set(guildId, entry);
  }
  return entry;
}

const getSettings = (guildId) => load(guildId).settings;
const anyEnabled = (s) => Object.keys(MODULES).some((k) => s[k]);

const SAVEABLE = new Set([...Object.keys(MODULES), 'action']);
function updateSettings(guildId, fields) {
  q.ensure.run(guildId);
  for (const [key, value] of Object.entries(fields)) {
    if (!SAVEABLE.has(key)) throw new Error(`Unknown AutoMod setting: ${key}`);
    db.prepare(`UPDATE automod_settings SET ${key} = ? WHERE guild_id = ?`).run(value, guildId);
  }
  cache.delete(guildId);
}

function setExempt(guildId, type, id, on) {
  q.ensure.run(guildId);
  const column = type === 'channel' ? 'exempt_channels' : 'exempt_roles';
  const list = new Set(getSettings(guildId)[column]);
  if (on) {
    if (!list.has(id) && list.size >= LIMITS.exempt) return false;
    list.add(id);
  } else list.delete(id);
  db.prepare(`UPDATE automod_settings SET ${column} = ? WHERE guild_id = ?`).run(JSON.stringify([...list]), guildId);
  cache.delete(guildId);
  return true;
}

// ----------------------------------------------------------- word / domain lists
const clean = (kind, value) =>
  kind === 'domain'
    ? value.toLowerCase().trim().replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0]
    : value.toLowerCase().trim().replace(/\s+/g, ' ');

function addEntry(guildId, kind, raw) {
  const value = clean(kind, raw);
  if (!value || value.length > 60) return { ok: false, reason: 'invalid' };
  if (kind === 'domain' && !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(value)) return { ok: false, reason: 'invalid' };
  if (q.count.get(guildId, kind).n >= LIMITS[kind]) return { ok: false, reason: 'limit' };
  q.ensure.run(guildId);
  const added = q.addEntry.run(guildId, kind, value).changes === 1;
  cache.delete(guildId);
  return { ok: true, added, value };
}
function removeEntry(guildId, kind, raw) {
  const removed = q.delEntry.run(guildId, kind, clean(kind, raw)).changes === 1;
  cache.delete(guildId);
  return removed;
}
const listEntries = (guildId, kind) => q.entries.all(guildId, kind).map((r) => r.value);

// ------------------------------------------------------------------- matching
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' };
function normalize(text) {
  return text
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/[​-‏⁠﻿]/g, '')
    .toLowerCase()
    .replace(/[013457@$!]/g, (c) => LEET[c]);
}
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function matcher(guildId) {
  const entry = load(guildId);
  if (!entry.words) {
    const words = listEntries(guildId, 'word');
    entry.words = words.length
      ? new RegExp(`(?<![\\p{L}\\p{N}])(?:${words.map(escapeRegex).join('|')})(?![\\p{L}\\p{N}])`, 'u')
      : null;
  }
  return entry.words;
}
function domains(guildId) {
  const entry = load(guildId);
  if (!entry.domains) entry.domains = [...DEFAULT_DOMAINS, ...listEntries(guildId, 'domain')];
  return entry.domains;
}

const URL_RE = /(?:https?:\/\/|www\.)[^\s<>]+/gi;
const INVITE_RE = /(?:discord(?:app)?\.com\/invite|discord\.gg|dsc\.gg)\/[a-z0-9-]+/i;

function hostOf(url) {
  try {
    return new URL(url.startsWith('http') ? url : `https://${url}`).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return null;
  }
}

// ----------------------------------------------------------------------- spam
const recent = new Map(); // "guild:user" -> [{ t, text }]
setInterval(() => {
  const cutoff = Date.now() - 15_000;
  for (const [key, list] of recent) {
    const kept = list.filter((m) => m.t > cutoff);
    if (kept.length) recent.set(key, kept); else recent.delete(key);
  }
}, 60_000).unref();

function isSpam(guildId, userId, text) {
  const key = `${guildId}:${userId}`;
  const now = Date.now();
  const list = (recent.get(key) ?? []).filter((m) => m.t > now - 10_000);
  list.push({ t: now, text });
  recent.set(key, list);
  const fast = list.filter((m) => m.t > now - 5_000).length >= 5;
  const repeats = text.length > 0 && list.filter((m) => m.text === text).length >= 3;
  return fast || repeats;
}

// ------------------------------------------------------------------- evaluate
// Returns { rule, label } for the first rule the message breaks, or null.
// `view` is a plain object so it can be tested without Discord:
//   { guildId, userId, content, mentionCount }
function evaluate(view, s) {
  const content = view.content ?? '';

  if (s.spam && isSpam(view.guildId, view.userId, content)) return { rule: 'spam', label: 'Spam' };

  if (s.mentions && view.mentionCount > MAX_MENTIONS) return { rule: 'mentions', label: `Mass mentions (${view.mentionCount})` };

  if (!content) return null;

  if (s.invites && INVITE_RE.test(content)) return { rule: 'invites', label: 'Discord invite' };

  if (s.links) {
    const allowed = domains(view.guildId);
    for (const url of content.match(URL_RE) ?? []) {
      const host = hostOf(url);
      if (!host || !allowed.some((d) => host === d || host.endsWith(`.${d}`))) return { rule: 'links', label: 'Link' };
    }
  }

  if (s.badwords) {
    const re = matcher(view.guildId);
    if (re && (re.test(content.toLowerCase()) || re.test(normalize(content)))) return { rule: 'badwords', label: 'Blocked word' };
  }

  if (s.caps) {
    const letters = content.replace(/[^\p{L}]/gu, '');
    if (letters.length >= 15) {
      const upper = letters.replace(/[^\p{Lu}]/gu, '').length;
      if (upper / letters.length >= 0.7) return { rule: 'caps', label: 'Excessive caps' };
    }
  }
  return null;
}

module.exports = {
  MODULES, ACTIONS, LIMITS, TIMEOUT_MS, MAX_MENTIONS, DEFAULT_DOMAINS,
  getSettings, anyEnabled, updateSettings, setExempt,
  addEntry, removeEntry, listEntries, evaluate, normalize,
};
