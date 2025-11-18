import OpenAI from "openai";
import fs from "fs";

let openai: OpenAI;

function getOpenAI() {
  if (!openai) {
    openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }
  return openai;
}

/**
 * Transcribe un archivo de audio usando OpenAI Whisper
 * @param audioPath Ruta al archivo de audio
 * @returns Texto transcrito
 */
export async function transcribeAudio(audioPath: string): Promise<string> {
  try {
    const client = getOpenAI();
    const transcription = await client.audio.transcriptions.create({
      file: fs.createReadStream(audioPath),
      model: "whisper-1",
      language: "es", // Español por defecto, puedes hacerlo configurable
    });

    return transcription.text;
  } catch (error) {
    console.error("Error transcribiendo audio:", error);
    throw new Error("No pude transcribir el audio. Intenta de nuevo.");
  }
}
