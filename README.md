# ULTRON — Multipurpose Discord Bot

A modular, event-driven Discord bot built with **Node.js**, **discord.js v14**, **SQLite**, and **Lavalink**. ULTRON combines server moderation, automated community management, interactive giveaways, utility commands, and voice-channel music in a single application.

Developed by **Gaurish Julka** as a software engineering project demonstrating asynchronous JavaScript, Discord API interactions, persistent configuration, and event-driven system design.

## Features

| Module | What it does |
| --- | --- |
| Moderation & AutoMod | Configurable spam, link, invite, and blocked-word rules; member warnings, moderation logs, bans, kicks, timeouts, and channel controls. |
| Server automation | Custom welcome messages, automatic role assignment, and per-server settings. |
| Giveaways | Create timed giveaways, accept interactive entries, choose winners, reroll, cancel, and list giveaways. |
| Music | Lavalink-backed audio playback, queues, loop, shuffle, volume controls, and audio filters. |
| Voice management | Lock and unlock channels, change member limits, rename channels, and manage connected members. |
| Utility & information | Polls, calculations, timestamps, server/member/role details, and interactive category-based help. |
| Persistence | SQLite-backed settings, warnings, AutoMod configuration, and giveaway data. |

## Technology stack

| Technology | Purpose |
| --- | --- |
| JavaScript (CommonJS), Node.js 24 | Runtime and application logic |
| discord.js v14 | Discord Gateway, slash commands, and interaction handling |
| better-sqlite3 / SQLite | Persistent server state |
| Lavalink v4 + lavalink-client | Music playback and voice-session management |
| dotenv | Environment-based configuration |

## Architecture

```mermaid
flowchart LR
    D["Discord Gateway and interactions"] <--> A["app.js · Discord client"]
    A --> C["commands/ · Slash commands"]
    A --> E["events/ · Event handlers"]
    C --> U["utils/ · Shared services"]
    E --> U
    U <--> S[("SQLite")]
    A <--> L["Lavalink node"]
    L --> V["Discord voice channels"]
```

Commands are loaded dynamically by category, rather than being registered manually in the application entry point. Event handlers process Discord activity, interaction buttons, AutoMod checks and giveaway scheduling. Shared utilities handle persistence, configuration, moderation and message presentation.

### Project structure

```text
ultron-bot/
├── app.js                    # Client initialization and event registration
├── commands/                 # 51 categorized slash command modules
│   ├── about/
│   ├── configuration/
│   ├── embed/
│   ├── fun/
│   ├── giveaways/
│   ├── information/
│   ├── moderation/
│   ├── music/
│   ├── stats/
│   ├── utility/
│   └── voice/
├── events/                   # Gateway and interaction handlers
├── utils/                    # Database, moderation and shared utilities
├── lavalink/
│   └── application.example.yml
├── deploy-commands.js        # Discord command registration
├── diagnose-lavalink.js      # Lavalink connection diagnostics
├── .env.example              # Configuration template
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

## Command reference

ULTRON includes **51 top-level slash command modules across 11 categories**. Several modules also expose multiple subcommands.

| Category | Commands |
| --- | --- |
| About (5) | `/botinfo`, `/invite`, `/ping`, `/privacy`, `/support` |
| Configuration (1) | `/setup` |
| Embed (1) | `/embed` |
| Fun (7) | `/8ball`, `/choose`, `/coinflip`, `/rate`, `/roll`, `/rps`, `/ship` |
| Giveaways (1) | `/giveaway` |
| Information (4) | `/avatar`, `/roleinfo`, `/serverinfo`, `/userinfo` |
| Moderation (15) | `/automod`, `/ban`, `/clearwarns`, `/kick`, `/lock`, `/mute`, `/nick`, `/purge`, `/role`, `/slowmode`, `/unban`, `/unlock`, `/unmute`, `/warn`, `/warnings` |
| Music (10) | `/filter`, `/loop`, `/nowplaying`, `/pause`, `/play`, `/queue`, `/shuffle`, `/skip`, `/stop`, `/volume` |
| Statistics (1) | `/membercount` |
| Utility (5) | `/calc`, `/emojis`, `/help`, `/poll`, `/timestamp` |
| Voice (1) | `/voice` |

### Example workflows

- Run `/setup welcome`, `/setup autorole`, or `/setup logs` to configure a server.
- Use `/automod status` and `/automod toggle` to review and manage automated rules.
- Use `/giveaway start` with a prize and duration (for example, `30m` or `2h`).
- Join a voice channel and use `/play` with an authorized audio source; manage playback with `/queue`, `/pause`, and `/skip`.
- Use `/help` for the complete interactive command menu.

## Getting started

This repository provides the source code; running your own instance requires a Discord application and a configured Lavalink node.

### 1. Prerequisites

- [Node.js](https://nodejs.org/) 24 recommended (the SQLite dependency requires Node.js 22 or later).
- [Git](https://git-scm.com/) if cloning the repository.
- A Discord account and a test server you can manage.
- [Lavalink v4](https://lavalink.dev/getting-started/) and Java 17 or later for local audio hosting.

### 2. Install dependencies

Clone or download the repository, then open its root folder in a terminal:

```bash
npm ci
```

### 3. Create and configure a Discord application

1. Open the [Discord Developer Portal](https://discord.com/developers/applications) and create an application with a bot.
2. Obtain the bot token and application ID, and identify the ID of your test server.
3. Install the bot into your test server using the `bot` and `applications.commands` scopes. Grant only the permissions needed for features you enable (for example, Manage Messages for message moderation, Manage Roles for auto-roles, and Connect/Speak for voice playback).
4. Ensure the bot's role is above roles it must manage or members it must moderate.

Enable **Server Members Intent** only if you want welcome messages and auto-roles; enable **Message Content Intent** for message-based AutoMod. Corresponding settings in the environment file must match the Developer Portal configuration. See [Discord's privileged-intent guide](https://support-dev.discord.com/hc/en-us/articles/6207308062871-What-are-Privileged-Intents).

### 4. Configure environment variables

Create a local `.env` file from the included template:

```powershell
Copy-Item .env.example .env
```

On macOS or Linux, use `cp .env.example .env` instead.

| Variable | Description |
| --- | --- |
| `TOKEN` | Your own Discord bot token (keep private). |
| `CLIENT_ID` | Discord application ID. |
| `GUILD_ID` | Test server ID for guild-only command registration. |
| `ENABLE_MEMBERS_INTENT` | Enables member-join features when set to `true`. |
| `ENABLE_MESSAGE_CONTENT_INTENT` | Enables content-based AutoMod when set to `true`. |
| `LAVALINK_HOST` | Lavalink hostname, default `localhost`. |
| `LAVALINK_PORT` | Lavalink port, default `2333`. |
| `LAVALINK_PASSWORD` | Your Lavalink server password (keep private). |
| `LAVALINK_SECURE` | Set to `true` for a TLS-enabled node. |
| `USE_PUBLIC_NODES` | Enables an optional separately configured fallback node. |

Optional fallback-node variables are documented in `.env.example`. Only configure a third-party node if you are authorized to use it.

### 5. Start Lavalink

If you already have access to a compatible Lavalink node, configure its connection details in `.env` and skip the local installation.

For a local node:

1. Download the official Lavalink v4 JAR from [Lavalink releases](https://github.com/lavalink-devs/Lavalink/releases) and place it inside the `lavalink/` directory as `Lavalink.jar`.
2. Copy `application.example.yml` to `application.yml` and replace its password placeholder. Set the same password in the root `.env` file. Review the included plugin and third-party service settings before running.
3. From `lavalink/`, start the server:

```bash
java -jar Lavalink.jar
```

Keep the Lavalink terminal running, and use another terminal for the bot.

### 6. Register slash commands and start the bot

From the project root:

```bash
npm run deploy
npm start
```

The first command registers slash commands in your configured test guild. The second starts the ULTRON client. When you intentionally want to register commands for your own bot globally, run:

```bash
npm run deploy:global
```

Command registration replaces the selected target's command list. Test on a development guild before registering globally.

## Troubleshooting

| Issue | What to check |
| --- | --- |
| Bot does not log in | Confirm the token and application configuration; never print or share the token. |
| Slash commands are missing | Check the application ID, test guild ID, installation scopes, and command deployment output. |
| Welcome or AutoMod features do not work | Confirm the relevant privileged intent is enabled both in the Developer Portal and in `.env`. |
| Music connection fails | Check the running Lavalink node, host, port, password and TLS configuration. |
| Moderation or role assignment fails | Check permissions, channel overrides, and the bot's role hierarchy. |

You can run the included Lavalink diagnostics from the project root:

```bash
node diagnose-lavalink.js
```

The bot contains custom emoji references and ULTRON-specific support links; update these for your own application if necessary. A fresh SQLite database will be created locally at runtime.

## Security and privacy

- Never commit `.env`, tokens, cookies, passwords, runtime database files, or logs.
- Install dependencies from the lockfile rather than committing `node_modules/`.
- Local Lavalink binaries, plugin downloads and actual server configuration are excluded from the repository.
- Keep the bot's permissions and access to stored server settings limited to the functionality you need.
- Read ULTRON's [Privacy Policy and Terms of Service](https://gaurishjulka028.github.io/ultron-bot-legal/).

If a bot token has been exposed publicly, reset it through the Discord Developer Portal before continuing.

## Developer

**Gaurish Julka**

[GitHub](https://github.com/gaurishjulka028) · [LinkedIn](https://www.linkedin.com/in/gaurish-julka)

