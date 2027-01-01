require("dotenv").config();

const {
  Client,
  GatewayIntentBits,
  Events,
  REST,
  Routes,
  SlashCommandBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require("discord.js");
const express = require("express");
const fs = require("node:fs/promises");
const path = require("node:path");
const {
  createRobloxAuthorizationUrl,
  consumeState,
  exchangeCode,
  fetchRobloxProfile
} = require("./roblox-oauth");

const required = ["DISCORD_TOKEN", "DISCORD_CLIENT_ID", "DISCORD_GUILD_ID"];
for (const key of required) {
  if (!process.env[key]) {
    console.error(`Missing environment variable: ${key}`);
    process.exit(1);
  }
}

const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers] });
const app = express();
const linksFile = path.join(__dirname, "..", "data", "roblox-links.json");

const commands = [
  new SlashCommandBuilder()
    .setName("ping")
    .setDescription("Prüft, ob der Palm City Bot erreichbar ist."),
  new SlashCommandBuilder()
    .setName("hilfe")
    .setDescription("Zeigt die Palm City Bot-Systeme / Shows bot systems."),
  new SlashCommandBuilder()
    .setName("roblox-verifizieren")
    .setDescription("Verknüpft deinen Roblox-Account / Link your Roblox account.")
].map(command => command.toJSON());

async function readLinks() {
  try {
    return JSON.parse(await fs.readFile(linksFile, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return {};
    throw error;
  }
}

async function saveLinks(links) {
  await fs.mkdir(path.dirname(linksFile), { recursive: true });
  const tempFile = linksFile + ".tmp";
  await fs.writeFile(tempFile, JSON.stringify(links, null, 2), { mode: 0o600 });
  await fs.rename(tempFile, linksFile);
}

async function registerCommands() {
  const rest = new REST({ version: "10" }).setToken(process.env.DISCORD_TOKEN);
  await rest.put(
    Routes.applicationGuildCommands(process.env.DISCORD_CLIENT_ID, process.env.DISCORD_GUILD_ID),
    { body: commands }
  );
  console.log("Palm City Bot slash commands registered.");
}

client.once(Events.ClientReady, readyClient => {
  console.log(`Palm City Bot online as ${readyClient.user.tag}`);
});

client.on(Events.InteractionCreate, async interaction => {
  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === "ping") {
    return interaction.reply({ content: "Palm City Bot: online / aktiv 🟢", ephemeral: true });
  }

  if (interaction.commandName === "hilfe") {
    return interaction.reply({
      content: [
        "**Palm City Bot | Systeme / Systems**",
        "• Roblox-Verifizierung / Roblox verification: `/roblox-verifizieren`",
        "• Dienstnummern & Personalverwaltung / Staff management: geplant / planned",
        "• Führerscheine / Driving licences: geplant / planned",
        "• Wirtschaftssystem / Economy: geplant / planned",
        "• Moderation & Protokolle / Moderation & logs: geplant / planned"
      ].join("\\n"),
      ephemeral: true
    });
  }

  if (interaction.commandName === "roblox-verifizieren") {
    if (!process.env.ROBLOX_CLIENT_ID || !process.env.ROBLOX_REDIRECT_URI) {
      return interaction.reply({
        content: "Die Roblox-Verifizierung ist noch nicht konfiguriert. / Roblox verification is not configured yet.",
        ephemeral: true
      });
    }

    try {
      const authorizationUrl = createRobloxAuthorizationUrl({
        discordId: interaction.user.id,
        guildId: interaction.guildId
      });
      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setLabel("Mit Roblox verbinden / Connect Roblox")
          .setStyle(ButtonStyle.Link)
          .setURL(authorizationUrl)
      );
      return interaction.reply({
        content: "Klicke auf den Button und melde dich direkt bei Roblox an. Gib dein Roblox-Passwort niemals im Discord ein. / Click below to sign in on Roblox. Never enter your Roblox password in Discord.",
        components: [row],
        ephemeral: true
      });
    } catch (error) {
      console.error("Could not start Roblox verification:", error);
      return interaction.reply({ content: "Verifizierung konnte nicht gestartet werden. / Could not start verification.", ephemeral: true });
    }
  }
});

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

app.get("/health", (_req, res) => res.status(200).send("Palm City Bot is running."));

app.get("/roblox/callback", async (req, res) => {
  const { code, state, error } = req.query;
  if (error) return res.status(400).send("Roblox login was cancelled. You can close this page.");
  if (typeof code !== "string" || typeof state !== "string") {
    return res.status(400).send("Invalid Roblox verification callback.");
  }

  const pendingLink = consumeState(state);
  if (!pendingLink) {
    return res.status(400).send("This verification link is invalid or expired. Run /roblox-verifizieren again.");
  }

  try {
    const accessToken = await exchangeCode(code, pendingLink.verifier);
    const profile = await fetchRobloxProfile(accessToken);
    const links = await readLinks();

    const existing = Object.entries(links).find(([discordId, item]) =>
      item.robloxId === profile.id && discordId !== pendingLink.discordId
    );
    if (existing) {
      return res.status(409).send("This Roblox account is already linked to another Discord account.");
    }

    links[pendingLink.discordId] = {
      robloxId: profile.id,
      username: profile.username,
      displayName: profile.displayName,
      verifiedAt: new Date().toISOString()
    };
    await saveLinks(links);

    const guild = await client.guilds.fetch(pendingLink.guildId);
    const member = await guild.members.fetch(pendingLink.discordId);
    if (process.env.VERIFIED_ROLE_ID) {
      await member.roles.add(process.env.VERIFIED_ROLE_ID, "Roblox account verified via Roblox OAuth");
    }

    return res.status(200).send(`<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Palm City Bot</title><body style="font-family:Arial,sans-serif;background:#eef5ff;color:#17345c;padding:40px"><main style="max-width:560px;margin:auto;background:white;padding:28px;border-radius:16px"><h1>Verifizierung erfolgreich!</h1><p>Roblox-Konto <strong>${escapeHtml(profile.username)}</strong> wurde mit deinem Discord-Konto verknüpft.</p><p>Du kannst dieses Fenster schließen und zu Discord zurückkehren.</p><p lang="en">Verification complete. You can close this window and return to Discord.</p></main></body></html>`);
  } catch (error) {
    console.error("Roblox callback failed:", error);
    return res.status(500).send("Verification could not be completed. Please return to Discord and try again.");
  }
});

app.listen(Number(process.env.PORT || 3000), "0.0.0.0", () => {
  console.log("Palm City Bot health and Roblox callback server is ready.");
});

(async () => {
  try {
    await registerCommands();
    await client.login(process.env.DISCORD_TOKEN);
  } catch (error) {
    console.error("Palm City Bot startup failed:", error);
    process.exit(1);
  }
})();
