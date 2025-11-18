import { streamText } from "ai";
import { anthropic } from "@ai-sdk/anthropic";

export async function POST(request: Request) {
  const { transcript } = await request.json();

  const result = streamText({
    model: anthropic("claude-sonnet-4-20250514"),
    prompt: `Eres un asistente que analiza transcripciones de audios de WhatsApp.

Transcripción del audio:
"${transcript}"

Por favor, proporciona:
1. **Resumen**: Un resumen conciso del audio (2-3 oraciones)
2. **Temas principales**: Los temas clave discutidos
3. **Action items**: Si hay tareas o acciones mencionadas, listálas
4. **Tono**: El tono emocional del mensaje (casual, urgente, informativo, etc.)

Formato tu respuesta de manera clara y estructurada.`,
  });

  return result.toTextStreamResponse();
}
