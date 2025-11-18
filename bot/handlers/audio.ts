import TelegramBot from "node-telegram-bot-api";
import axios from "axios";
import fs from "fs";
import path from "path";
import { transcribeAudio } from "../services/transcribe";
import { saveUserTranscription } from "./commands";

/**
 * Maneja mensajes de voz/audio
 */
export async function handleAudio(bot: TelegramBot, msg: TelegramBot.Message) {
  const chatId = msg.chat.id;
  const userId = msg.from?.id;

  if (!userId) {
    await bot.sendMessage(chatId, "No pude identificar tu usuario.");
    return;
  }

  try {
    // Enviar mensaje de "procesando"
    const processingMsg = await bot.sendMessage(
      chatId,
      "🎤 Descargando audio..."
    );

    // Obtener información del archivo
    const fileId = msg.voice?.file_id || msg.audio?.file_id;
    if (!fileId) {
      await bot.deleteMessage(chatId, processingMsg.message_id);
      await bot.sendMessage(chatId, "❌ No pude obtener el archivo de audio.");
      return;
    }

    const file = await bot.getFile(fileId);
    const filePath = file.file_path;

    if (!filePath) {
      await bot.deleteMessage(chatId, processingMsg.message_id);
      await bot.sendMessage(
        chatId,
        "❌ No pude obtener la ruta del archivo."
      );
      return;
    }

    // Descargar el archivo
    const fileUrl = `https://api.telegram.org/file/bot${process.env.TELEGRAM_BOT_TOKEN}/${filePath}`;
    const response = await axios.get(fileUrl, { responseType: "arraybuffer" });

    // Guardar temporalmente
    const tempDir = path.join(process.cwd(), "temp");
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }

    const extension = path.extname(filePath) || ".ogg";
    const tempFilePath = path.join(tempDir, `audio_${Date.now()}${extension}`);
    fs.writeFileSync(tempFilePath, response.data);

    // Actualizar mensaje
    await bot.editMessageText("🔄 Transcribiendo audio...", {
      chat_id: chatId,
      message_id: processingMsg.message_id,
    });

    // Transcribir
    const transcription = await transcribeAudio(tempFilePath);

    // Limpiar archivo temporal
    fs.unlinkSync(tempFilePath);

    // Guardar transcripción para el usuario
    saveUserTranscription(userId, transcription);

    // Eliminar mensaje de procesando
    await bot.deleteMessage(chatId, processingMsg.message_id);

    // Enviar transcripción
    await bot.sendMessage(chatId, `✅ **Transcripción:**\n\n${transcription}`, {
      parse_mode: "Markdown",
    });

    // Sugerencia
    await bot.sendMessage(
      chatId,
      "💡 _Tip: Escribe /resumen para obtener un análisis detallado_",
      { parse_mode: "Markdown" }
    );
  } catch (error) {
    console.error("Error procesando audio:", error);
    await bot.sendMessage(
      chatId,
      "❌ Hubo un error al procesar el audio. Asegúrate de enviar un mensaje de voz o archivo de audio válido."
    );
  }
}
