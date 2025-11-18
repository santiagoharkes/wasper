import Anthropic from "@anthropic-ai/sdk";

let anthropic: Anthropic;

function getAnthropic() {
  if (!anthropic) {
    anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
    });
  }
  return anthropic;
}

/**
 * Analiza una transcripción usando Claude
 * @param transcription Texto de la transcripción a analizar
 * @returns Análisis formateado
 */
export async function analyzeTranscription(
  transcription: string
): Promise<string> {
  try {
    const client = getAnthropic();
    const message = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1024,
      messages: [
        {
          role: "user",
          content: transcription,
        },
      ],
      system: `Eres un asistente que analiza transcripciones de audios de WhatsApp.

Por favor, proporciona:
1. **Resumen**: Un resumen conciso del audio (2-3 oraciones)
2. **Temas principales**: Los temas clave discutidos
3. **Action items**: Si hay tareas o acciones mencionadas, listálas
4. **Tono**: El tono emocional del mensaje (casual, urgente, informativo, etc.)

Formato tu respuesta de manera clara y estructurada.`,
    });

    // Extraer el texto de la respuesta
    const textContent = message.content.find((block) => block.type === "text");
    if (textContent && textContent.type === "text") {
      return textContent.text;
    }

    throw new Error("No se pudo obtener respuesta del modelo");
  } catch (error) {
    console.error("Error analizando transcripción:", error);
    throw new Error("No pude analizar la transcripción. Intenta de nuevo.");
  }
}
