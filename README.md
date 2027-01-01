# Palm City Bot

Discord bot for a Roblox Notruf Hamburg roleplay community. Interface messages are German and English; the project uses a blue/white visual style.

## Current features
- Discord.js v14 bot and guild slash-command registration
- `/ping` and `/hilfe`
- `/roblox-verifizieren`: Roblox OAuth 2.0 Authorization Code flow with PKCE
- Roblox identity retrieved from the official `/oauth/v1/userinfo` endpoint
- Discord ID ↔ Roblox user ID mapping
- Optional automatic Discord verified-role assignment
- One-time, 10-minute OAuth state and PKCE verifier
- Health endpoint at `/health`

## Roblox OAuth setup
1. Register an OAuth app in the Roblox Creator Dashboard.
2. Select the Account Linking Tools category if available.
3. Request only `openid` and `profile` scopes.
4. Add the exact HTTPS redirect URL: `https://YOUR-DOMAIN/roblox/callback`.
5. Copy the OAuth Client ID into `ROBLOX_CLIENT_ID`.
6. Set `ROBLOX_REDIRECT_URI` to the exact same URL.
7. Do not share or commit OAuth secrets. This implementation uses PKCE and does not need a Roblox client secret.

## Discord setup
1. Create a Discord application and bot.
2. Invite it with the `bot` and `applications.commands` scopes.
3. Enable the Server Members Intent if you want automatic role assignment.
4. Give the bot Manage Roles and move its role above the verified role.
5. Set `DISCORD_TOKEN`, `DISCORD_CLIENT_ID`, `DISCORD_GUILD_ID` and optionally `VERIFIED_ROLE_ID`.

## Local run
- Node.js 20+
- `npm install`
- Copy `.env.example` to `.env` and fill it in
- `npm start`

## Storage and production notes
The current prototype stores only the Roblox/Discord ID mapping and basic profile metadata in `data/roblox-links.json`; OAuth access tokens are not stored. The pending OAuth state is held in memory and expires after 10 minutes. A restart invalidates in-progress links. The local JSON file is not durable on many free hosting services; before a public production launch, move mappings to a persistent database (for example PostgreSQL) and add rate limiting, privacy/retention controls, and an unlink command.

This bot does not ask for Roblox passwords and does not bypass Roblox login or verification.
