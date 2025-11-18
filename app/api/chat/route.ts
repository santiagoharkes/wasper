import { anthropic } from "@ai-sdk/anthropic";
import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  streamText,
  type ModelMessage,
  type UIMessage,
} from "ai";

export async function POST(req: Request): Promise<Response> {
  const body = await req.json();

  const messages: UIMessage[] = body.messages;

  const modelMessages: ModelMessage[] = convertToModelMessages(messages);

  const streamTextResult = streamText({
    model: anthropic("claude-sonnet-4-20250514"),
    system: `Eres un asistente que analiza transcripciones de audios de WhatsApp.

Por favor, proporciona:
1. **Resumen**: Un resumen conciso del audio (2-3 oraciones)
2. **Temas principales**: Los temas clave discutidos
3. **Action items**: Si hay tareas o acciones mencionadas, listálas
4. **Tono**: El tono emocional del mensaje (casual, urgente, informativo, etc.)

Formato tu respuesta de manera clara y estructurada.`,
    messages: modelMessages,
  });

  const stream = streamTextResult.toUIMessageStream();

  return createUIMessageStreamResponse({
    stream,
  });
}
