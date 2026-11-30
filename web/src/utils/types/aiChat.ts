/** Kontext aktuální stránky, který widget posílá s každou zprávou. */
export type AiChatPageContext = {
  url: string;
  title: string;
  text: string;
};

export type AiChatRequest = {
  message: string;
  conversation_id?: string | null;
  page: AiChatPageContext;
};

export type AiChatRole = "user" | "assistant";

export type AiChatMessage = {
  id: string;
  role: AiChatRole;
  content: string;
  /** Odpověď se právě streamuje. */
  pending?: boolean;
  /** Chybová hláška místo odpovědi. */
  error?: boolean;
};

export type AiChatHistoryResponse = {
  messages: { role: AiChatRole; content: string }[];
};

/** Callbacky pro události SSE z `ai_chat/chat.php`. */
export type AiChatStreamHandlers = {
  onConversation: (id: string) => void;
  onDelta: (text: string) => void;
  onTool: (label: string) => void;
  onDone: () => void;
  onError: (message: string) => void;
};
