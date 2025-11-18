/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState, useRef } from "react";
import { FFmpeg } from "@ffmpeg/ffmpeg";
import { fetchFile, toBlobURL } from "@ffmpeg/util";
import { useChat } from "@ai-sdk/react";
import ReactMarkdown from "react-markdown";

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [transcription, setTranscription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [convertingAudio, setConvertingAudio] = useState(false);

  const ffmpegRef = useRef<FFmpeg | null>(null);
  const [ffmpegLoaded, setFfmpegLoaded] = useState(false);

  // Hook de streaming - versión correcta para AI SDK 5.0
  const { messages, sendMessage, status } = useChat();

  const loadFFmpeg = async () => {
    if (ffmpegLoaded) return;

    if (!ffmpegRef.current) {
      ffmpegRef.current = new FFmpeg();
    }

    const ffmpeg = ffmpegRef.current;
    const baseURL = "https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd";

    await ffmpeg.load({
      coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, "text/javascript"),
      wasmURL: await toBlobURL(
        `${baseURL}/ffmpeg-core.wasm`,
        "application/wasm"
      ),
    });

    setFfmpegLoaded(true);
  };

  // Convertir audio a formato compatible
  const convertAudio = async (inputFile: File): Promise<File> => {
    await loadFFmpeg();
    setConvertingAudio(true);

    try {
      const ffmpeg = ffmpegRef.current!;

      // Escribir archivo input
      await ffmpeg.writeFile("input.opus", await fetchFile(inputFile));

      // Convertir a mp3
      await ffmpeg.exec(["-i", "input.opus", "output.mp3"]);

      // Leer archivo output
      const data = await ffmpeg.readFile("output.mp3");

      // Asegurar que es Uint8Array y crear Blob
      const uint8Array = new Uint8Array(data as Uint8Array);
      const mp3Blob = new Blob([uint8Array], { type: "audio/mp3" });

      return new File([mp3Blob], inputFile.name.replace(/\.opus$/, ".mp3"), {
        type: "audio/mp3",
      });
    } finally {
      setConvertingAudio(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setTranscription("");
      setError("");
    }
  };

  const handleTranscribe = async () => {
    if (!file) return;

    setLoading(true);
    setError("");
    setTranscription("");

    try {
      let audioToTranscribe = file;

      if (file.name.endsWith(".opus")) {
        console.log("Convirtiendo .opus a .mp3...");
        audioToTranscribe = await convertAudio(file);
        console.log("Conversión completada");
      }

      const formData = new FormData();
      formData.append("audio", audioToTranscribe);

      const response = await fetch("/api/transcribe", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Error al transcribir");
      }

      setTranscription(data.text);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyze = async () => {
    if (!transcription) return;

    // Enviar mensaje - API endpoint configurado en useChat
    await sendMessage({
      text: transcription,
    });
  };

  // Obtener el último mensaje del asistente
  const assistantMessage = messages.find((m: any) => m.role === "assistant");

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-800 mb-2">
              🎤 Transcriptor de Audios + AI
            </h1>
            <p className="text-gray-600">
              Transcribe y analiza tus audios de WhatsApp con IA
            </p>
          </div>

          <div className="space-y-6">
            <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center hover:border-indigo-500 transition-colors">
              <input
                type="file"
                accept="audio/*"
                onChange={handleFileChange}
                className="hidden"
                id="audio-upload"
              />
              <label
                htmlFor="audio-upload"
                className="cursor-pointer flex flex-col items-center space-y-3"
              >
                <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center">
                  <svg
                    className="w-8 h-8 text-indigo-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                    />
                  </svg>
                </div>
                <div>
                  <p className="text-lg font-medium text-gray-700">
                    {file ? file.name : "Seleccionar audio"}
                  </p>
                  <p className="text-sm text-gray-500 mt-1">
                    Cualquier formato de audio (máx. 25MB)
                  </p>
                </div>
              </label>
            </div>

            {file && (
              <button
                onClick={handleTranscribe}
                disabled={loading || convertingAudio}
                className="w-full bg-indigo-600 text-white py-3 px-6 rounded-xl font-medium hover:bg-indigo-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
              >
                {convertingAudio ? (
                  <span className="flex items-center justify-center space-x-2">
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                        fill="none"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    <span>Convirtiendo audio...</span>
                  </span>
                ) : loading ? (
                  <span className="flex items-center justify-center space-x-2">
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                        fill="none"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    <span>Transcribiendo...</span>
                  </span>
                ) : (
                  "Transcribir Audio"
                )}
              </button>
            )}

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl">
                <p className="font-medium">❌ Error</p>
                <p className="text-sm mt-1">{error}</p>
              </div>
            )}

            {transcription && (
              <div className="space-y-4">
                <div className="bg-green-50 border border-green-200 rounded-xl p-6">
                  <p className="font-medium text-green-800 mb-3">
                    ✅ Transcripción:
                  </p>
                  <p className="text-gray-800 whitespace-pre-wrap leading-relaxed">
                    {transcription}
                  </p>
                  <button
                    onClick={() => navigator.clipboard.writeText(transcription)}
                    className="mt-4 text-sm text-indigo-600 hover:text-indigo-800 font-medium"
                  >
                    📋 Copiar transcripción
                  </button>
                </div>

                <button
                  onClick={handleAnalyze}
                  disabled={status === "streaming" || status === "submitted"}
                  className="w-full bg-purple-600 text-white py-3 px-6 rounded-xl font-medium hover:bg-purple-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                >
                  {status === "streaming" || status === "submitted" ? (
                    <span className="flex items-center justify-center space-x-2">
                      <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                          fill="none"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        />
                      </svg>
                      <span>Analizando con IA...</span>
                    </span>
                  ) : (
                    "🤖 Analizar con Claude"
                  )}
                </button>
              </div>
            )}

            {/* Mostrar análisis con streaming */}
            {assistantMessage && (
              <div className="bg-purple-50 border border-purple-200 rounded-xl p-6">
                <p className="font-medium text-purple-800 mb-3">
                  🤖 Análisis de IA:
                </p>
                <div className="markdown-content">
                  <ReactMarkdown>
                    {assistantMessage.parts
                      ?.filter((p: any) => p.type === "text")
                      .map((p: any) => p.text)
                      .join("") || ""}
                  </ReactMarkdown>
                </div>
                <button
                  onClick={() => {
                    const text = assistantMessage.parts
                      ?.filter((p: any) => p.type === "text")
                      .map((p: any) => p.text)
                      .join("");
                    if (text) navigator.clipboard.writeText(text);
                  }}
                  className="mt-4 text-sm text-purple-600 hover:text-purple-800 font-medium"
                >
                  📋 Copiar análisis
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 text-center text-sm text-gray-600">
          <p>Powered by OpenAI Whisper + Claude</p>
        </div>
      </div>
    </main>
  );
}
// Convertir audio a formato compatible
// const convertAudio = async (inputFile: File): Promise<File> => {
//   await loadFFmpeg();
//   setConvertingAudio(true);

//   try {
//     const ffmpeg = ffmpegRef.current;

//     // Escribir archivo input
//     await ffmpeg.writeFile("input.opus", await fetchFile(inputFile));

//     // Convertir a mp3
//     await ffmpeg.exec(["-i", "input.opus", "output.mp3"]);

//     // Leer archivo output
//     const data = await ffmpeg.readFile("output.mp3");

//     // Asegurar que es Uint8Array y crear Blob
//     const uint8Array = new Uint8Array(data as Uint8Array);
//     const mp3Blob = new Blob([uint8Array], { type: "audio/mp3" });

//     return new File([mp3Blob], inputFile.name.replace(/\.opus$/, ".mp3"), {
//       type: "audio/mp3",
//     });
//   } finally {
//     setConvertingAudio(false);
//   }
// };
