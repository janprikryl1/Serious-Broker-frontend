import { api } from "./axiosInstance.ts";
import { backendUrl } from "../../env.ts";
import type {
  AiChatDraft,
  AiChatHistoryResponse,
  AiChatRequest,
  AiChatStreamHandlers,
} from "../types/aiChat.ts";

const CHAT_PATH = "ai_chat/chat.php";

/**
 * Pošle zprávu AI asistentovi a čte odpověď jako Server-Sent Events.
 *
 * Záměrně `fetch`, ne axios: axios v prohlížeči neumí číst tělo odpovědi
 * průběžně, takže by se text zobrazil až celý najednou. Token se připojuje
 * stejně jako v `axiosInstance.ts`. API klíč Anthropicu je jen na serveru.
 */
export const streamAiChat = async (
  request: AiChatRequest,
  handlers: AiChatStreamHandlers,
  signal: AbortSignal,
  fallbackError: string,
): Promise<void> => {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "text/event-stream",
  };
  const token = localStorage.getItem("token");
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(new URL(CHAT_PATH, backendUrl).toString(), {
    method: "POST",
    headers,
    body: JSON.stringify(request),
    signal,
  });

  const contentType = response.headers.get("Content-Type") ?? "";
  if (!response.ok || !contentType.includes("text/event-stream") || !response.body) {
    // Chyby před začátkem streamu (limit, vypnutý chat, validace) jsou JSON.
    let message = fallbackError;
    try {
      const data = (await response.json()) as { message?: string };
      if (data.message) message = data.message;
    } catch {
      // tělo není JSON - zůstane obecná hláška
    }
    handlers.onError(message);
    return;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finished = false;

  const dispatch = (raw: string) => {
    let event = "message";
    const dataLines: string[] = [];
    for (const line of raw.split(/\r?\n/)) {
      if (line.startsWith("event:")) event = line.slice(6).trim();
      else if (line.startsWith("data:")) dataLines.push(line.slice(5).trimStart());
    }
    if (dataLines.length === 0) return;
    let data: Record<string, unknown>;
    try {
      data = JSON.parse(dataLines.join("\n")) as Record<string, unknown>;
    } catch {
      return;
    }
    switch (event) {
      case "conversation":
        if (typeof data.id === "string") handlers.onConversation(data.id);
        break;
      case "delta":
        if (typeof data.text === "string") handlers.onDelta(data.text);
        break;
      case "tool":
        if (typeof data.label === "string") handlers.onTool(data.label);
        break;
      case "draft":
        if (
          (data.kind === "portfolio" || data.kind === "investment_plan" || data.kind === "traffic_light") &&
          typeof data.form === "object" &&
          data.form !== null
        ) {
          handlers.onDraft(data as unknown as AiChatDraft);
        }
        break;
      case "action":
        if (data.area === "watchlist" || data.area === "achievements") handlers.onAction(data.area);
        break;
      case "done":
        finished = true;
        handlers.onDone();
        break;
      case "error":
        finished = true;
        handlers.onError(typeof data.message === "string" ? data.message : fallbackError);
        break;
    }
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n");
    let separator = buffer.indexOf("\n\n");
    while (separator !== -1) {
      dispatch(buffer.slice(0, separator));
      buffer = buffer.slice(separator + 2);
      separator = buffer.indexOf("\n\n");
    }
  }
  if (buffer.trim() !== "") dispatch(buffer);
  if (!finished) handlers.onError(fallbackError);
};

/** Zprávy konverzace pro obnovení widgetu po přechodu na jinou stránku. */
export const getAiChatHistory = async (conversationId: string) => {
  return await api.get<AiChatHistoryResponse>("ai_chat/history.php", {
    params: { conversation_id: conversationId },
  });
};
