# NRH | City Management

Discord-Bot-Grundgerüst für eine Roblox-Notruf-Hamburg-Roleplay-Community.

## Bereits vorbereitet
- Discord.js v14 Bot-Grundgerüst
- Slash-Commands `/ping` und `/hilfe`
- Health-Endpoint unter `/health`
- Konfiguration über Umgebungsvariablen statt fest eingetragener Tokens

## Geplante Module
1. Discord- und Roblox-Verifizierung (Roblox OAuth 2.0)
2. Dienstnummern, Dienststatus und Personalakten
3. Führerschein- und Lizenzverwaltung
4. Spielgeldkonto und Überweisungen
5. Moderation, Anti-Spam und Audit-Logs
6. Tickets, Bewerbungen und automatische Nachrichten

## Lokal starten
1. Node.js 20 oder neuer installieren.
2. `npm install` ausführen.
3. `.env.example` nach `.env` kopieren und die Werte eintragen.
4. `npm start` ausführen.

## Discord Developer Portal
- Bot anlegen und Token als `DISCORD_TOKEN` hinterlegen.
- Application ID als `DISCORD_CLIENT_ID` hinterlegen.
- Server-ID als `DISCORD_GUILD_ID` hinterlegen.
- Beim Einladen mindestens die Scopes `bot` und `applications.commands` auswählen.
- Token niemals in GitHub hochladen oder mit anderen teilen.

## Roblox-Verifizierung
Die echte Account-Verknüpfung wird über Roblox OAuth 2.0 umgesetzt. Dafür muss eine Roblox-OAuth-App registriert und eine Redirect-URL konfiguriert werden. Das Bot-Projekt fragt keine Roblox-Passwörter ab.

## Hosting
Ein normaler Discord-Gateway-Bot benötigt einen dauerhaft laufenden Prozess. Render-Free-Webservices schlafen bei Inaktivität ein und sind deshalb nur für Tests geeignet; Render-Background-Worker sind kostenpflichtig. Hosting-Anbieter und deren Tarife vor dem Deployment prüfen.
