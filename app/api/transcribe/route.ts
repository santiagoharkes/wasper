/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const audioFile = formData.get("audio") as File;

    if (!audioFile) {
      return NextResponse.json(
        { error: "No se proporcionó un archivo de audio" },
        { status: 400 }
      );
    }

    // Validar tipo de archivo
    const validTypes = [
      "audio/ogg",
      "audio/opus",
      "audio/mpeg",
      "audio/mp3",
      "audio/mp4",
      "audio/wav",
      "audio/webm",
    ];

    if (!validTypes.includes(audioFile.type)) {
      return NextResponse.json(
        { error: "Formato de audio no soportado" },
        { status: 400 }
      );
    }

    // Validar tamaño (25MB máximo para Whisper)
    const maxSize = 25 * 1024 * 1024; // 25MB en bytes
    if (audioFile.size > maxSize) {
      return NextResponse.json(
        { error: "El archivo es muy grande (máximo 25MB)" },
        { status: 400 }
      );
    }

    console.log("Transcribiendo audio...", {
      name: audioFile.name,
      type: audioFile.type,
      size: `${(audioFile.size / 1024).toFixed(2)} KB`,
    });

    // Transcribir con Whisper
    const transcription = await openai.audio.transcriptions.create({
      file: audioFile,
      model: "whisper-1",
      language: "es", // Optimiza para español
      response_format: "json", // Otras opciones: 'text', 'srt', 'vtt'
    });

    return NextResponse.json({
      text: transcription.text,
      duration: audioFile.size, // Aproximado
    });
  } catch (error: any) {
    console.error("Error al transcribir:", error);

    return NextResponse.json(
      { error: error.message || "Error al transcribir el audio" },
      { status: 500 }
    );
  }
}
