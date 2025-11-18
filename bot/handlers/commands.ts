import TelegramBot from "node-telegram-bot-api";
import { analyzeTranscription } from "../services/analyze";

// Almacén simple en memoria: userId -> última transcripción
const userTranscriptions = new Map<number, string>();

/**
 * Guarda la transcripción de un usuario
 */
export function saveUserTranscription(userId: number, transcription: string) {
  userTranscriptions.set(userId, transcription);
}

/**
 * Maneja el comando /start
 */
export async function handleStart(
  bot: TelegramBot,
  msg: TelegramBot.Message
) {
  const chatId = msg.chat.id;
  const welcomeMessage = `
¡Hola! 👋 Soy tu bot transcriptor de audios.

**¿Qué puedo hacer?**
🎤 Envíame un mensaje de voz y lo transcribiré automáticamente
📝 Escribe /resumen para obtener un análisis detallado de tu última transcripción
❓ Escribe /help para ver esta ayuda de nuevo

¡Adelante, envíame un audio!
  `.trim();

  await bot.sendMessage(chatId, welcomeMessage, { parse_mode: "Markdown" });
}

/**
 * Maneja el comando /help
 */
export async function handleHelp(bot: TelegramBot, msg: TelegramBot.Message) {
  const chatId = msg.chat.id;
  const helpMessage = `
**Comandos disponibles:**

/start - Mensaje de bienvenida
/help - Muestra esta ayuda
/resumen - Analiza tu última transcripción con IA

**Cómo usar:**
1️⃣ Envía un mensaje de voz
2️⃣ Espera la transcripción
3️⃣ (Opcional) Escribe /resumen para análisis detallado
  `.trim();

  await bot.sendMessage(chatId, helpMessage, { parse_mode: "Markdown" });
}

/**
 * Maneja el comando /resumen
 */
export async function handleResumen(
  bot: TelegramBot,
  msg: TelegramBot.Message
) {
  const chatId = msg.chat.id;
  const userId = msg.from?.id;

  if (!userId) {
    await bot.sendMessage(chatId, "No pude identificar tu usuario.");
    return;
  }

  // Obtener la última transcripción del usuario
  const transcription = userTranscriptions.get(userId);

  if (!transcription) {
    await bot.sendMessage(
      chatId,
      "❌ No tengo ninguna transcripción tuya todavía.\n\nPrimero envíame un audio para transcribirlo."
    );
    return;
  }

  try {
    // Enviar mensaje de "procesando"
    const processingMsg = await bot.sendMessage(
      chatId,
      "🤖 Analizando tu transcripción..."
    );

    // Analizar con Claude
    const analysis = await analyzeTranscription(transcription);

    // Eliminar mensaje de procesando
    await bot.deleteMessage(chatId, processingMsg.message_id);

    // Enviar análisis
    await bot.sendMessage(chatId, `📊 **Análisis:**\n\n${analysis}`, {
      parse_mode: "Markdown",
    });
  } catch (error) {
    console.error("Error en /resumen:", error);
    await bot.sendMessage(
      chatId,
      "❌ Hubo un error al analizar la transcripción. Intenta de nuevo."
    );
  }
}
