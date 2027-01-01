const crypto = require("node:crypto");

const pending = new Map();
const STATE_TTL_MS = 10 * 60 * 1000;

function base64url(buffer) {
  return buffer.toString("base64").replace(/=/g, "").replace(/\\+/g, "-").replace(/\\//g, "_");
}

function createRobloxAuthorizationUrl({ discordId, guildId }) {
  const clientId = process.env.ROBLOX_CLIENT_ID;
  const redirectUri = process.env.ROBLOX_REDIRECT_URI;
  if (!clientId || !redirectUri) throw new Error("Roblox OAuth is not configured.");

  const state = base64url(crypto.randomBytes(32));
  const verifier = base64url(crypto.randomBytes(48));
  const challenge = base64url(crypto.createHash("sha256").update(verifier).digest());

  pending.set(state, {
    discordId,
    guildId,
    verifier,
    createdAt: Date.now()
  });

  const url = new URL("https://apis.roblox.com/oauth/v1/authorize");
  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: "openid profile",
    response_type: "code",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256"
  }).toString();

  return url.toString();
}

function consumeState(state) {
  const entry = pending.get(state);
  if (!entry) return null;
  pending.delete(state);
  if (Date.now() - entry.createdAt > STATE_TTL_MS) return null;
  return entry;
}

async function exchangeCode(code, verifier) {
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    client_id: process.env.ROBLOX_CLIENT_ID,
    redirect_uri: process.env.ROBLOX_REDIRECT_URI,
    code_verifier: verifier
  });

  const response = await fetch("https://apis.roblox.com/oauth/v1/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body
  });
  const data = await response.json();
  if (!response.ok || !data.access_token) {
    throw new Error(data.error_description || data.error || "Roblox token exchange failed.");
  }
  return data.access_token;
}

async function fetchRobloxProfile(accessToken) {
  const response = await fetch("https://apis.roblox.com/oauth/v1/userinfo", {
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  const data = await response.json();
  if (!response.ok || !data.sub) {
    throw new Error("Roblox account information could not be verified.");
  }
  return {
    id: String(data.sub),
    username: String(data.preferred_username || data.nickname || data.name || "Roblox user"),
    displayName: String(data.name || data.nickname || data.preferred_username || "Roblox user")
  };
}

module.exports = {
  createRobloxAuthorizationUrl,
  consumeState,
  exchangeCode,
  fetchRobloxProfile
};
