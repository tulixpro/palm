require("dotenv").config();

const { Client, GatewayIntentBits, Events, REST, Routes, SlashCommandBuilder } = require("discord.js");
const express = require("express");

const required = ["DISCORD_TOKEN", "DISCORD_CLIENT_ID", "DISCORD_GUILD_ID"];
for (const key of required) {
  if (!process.env[key]) {
    console.error(`Missing environment variable: ${key}`);
    process.exit(1);
  }
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

const commands = [
  new SlashCommandBuilder()
    .setName("ping")
    .setDescription("Prüft, ob der NRH-Bot erreichbar ist."),
  new SlashCommandBuilder()
    .setName("hilfe")
    .setDescription("Zeigt die verfügbaren NRH-Systeme.")
].map(command => command.toJSON());

async function registerCommands() {
  const rest = new REST({ version: "10" }).setToken(process.env.DISCORD_TOKEN);
  await rest.put(
    Routes.applicationGuildCommands(process.env.DISCORD_CLIENT_ID, process.env.DISCORD_GUILD_ID),
    { body: commands }
  );
  console.log("NRH Slash-Commands wurden registriert.");
}

client.once(Events.ClientReady, readyClient => {
  console.log(`NRH | City Management ist online als ${readyClient.user.tag}`);
});

client.on(Events.InteractionCreate, async interaction => {
  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === "ping") {
    return interaction.reply({ content: "NRH-System online. 🟢", ephemeral: true });
  }

  if (interaction.commandName === "hilfe") {
    return interaction.reply({
      content: [
        "**NRH | City Management**",
        "• Roblox-Verifizierung — in Vorbereitung",
        "• Dienstnummern und Personalverwaltung — in Vorbereitung",
        "• Führerscheinverwaltung — in Vorbereitung",
        "• Wirtschaftssystem — in Vorbereitung",
        "• Moderation und Protokolle — in Vorbereitung"
      ].join("\n"),
      ephemeral: true
    });
  }
});

const app = express();
app.get("/health", (_req, res) => res.status(200).send("NRH bot service is running."));
app.listen(Number(process.env.PORT || 3000), "0.0.0.0", () => {
  console.log("NRH health endpoint is ready.");
});

(async () => {
  try {
    await registerCommands();
    await client.login(process.env.DISCORD_TOKEN);
  } catch (error) {
    console.error("NRH startup failed:", error);
    process.exit(1);
  }
})();
