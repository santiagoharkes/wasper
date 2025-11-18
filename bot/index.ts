// IMPORTANTE: Cargar variables de entorno PRIMERO
import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import TelegramBot from "node-telegram-bot-api";
import { handleStart, handleHelp, handleResumen } from "./handlers/commands";
import { handleAudio } from "./handlers/audio";

const token = process.env.TELEGRAM_BOT_TOKEN;

if (!token) {
  console.error("❌ Error: TELEGRAM_BOT_TOKEN no está configurado en .env.local");
  process.exit(1);
}

if (!process.env.OPENAI_API_KEY) {
  console.error("❌ Error: OPENAI_API_KEY no está configurado en .env.local");
  process.exit(1);
}

if (!process.env.ANTHROPIC_API_KEY) {
  console.error("❌ Error: ANTHROPIC_API_KEY no está configurado en .env.local");
  process.exit(1);
}

console.log("🤖 Iniciando bot de Telegram...");

// Crear instancia del bot con polling
const bot = new TelegramBot(token, { polling: true });

// Comandos
bot.onText(/\/start/, (msg) => handleStart(bot, msg));
bot.onText(/\/help/, (msg) => handleHelp(bot, msg));
bot.onText(/\/resumen/, (msg) => handleResumen(bot, msg));

// Mensajes de voz
bot.on("voice", (msg) => handleAudio(bot, msg));

// Archivos de audio
bot.on("audio", (msg) => handleAudio(bot, msg));

// Manejo de errores
bot.on("polling_error", (error) => {
  console.error("❌ Error de polling:", error);
});

console.log("✅ Bot iniciado correctamente!");
console.log("📱 Busca tu bot en Telegram y envíale /start");
console.log("\n💡 Presiona Ctrl+C para detener el bot\n");
