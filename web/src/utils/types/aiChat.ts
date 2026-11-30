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

/** Formuláře, které AI asistent umí předvyplnit (událost `draft` z `ai_chat/chat.php`). */
export type AiChatDraftForms = {
  portfolio: {
    name: string;
    description: string;
    assets: { id: number; name: string; asset_label: string; allocation: number; photo: string }[];
  };
  investment_plan: {
    name: string;
    description: string;
    binance_asset_id: number;
    index_name: string;
    investment_amount: number | null;
    currency: string;
    frequency: "day" | "week" | "month";
    day_of_period: number | null;
    investment_hour: number | null;
    start_date: string | null;
    buy_traffic_light_id: number | null;
    buy_traffic_light_name: string | null;
    sell_traffic_light_id: number | null;
    sell_traffic_light_name: string | null;
  };
  traffic_light: {
    name: string;
    type: "buy" | "sell";
    reference: string;
    triggers: { event: string; eventByPercentage: number; action: string; actionByPercentage: number }[];
  };
};

export type AiChatDraftKind = keyof AiChatDraftForms;

export type AiChatDraft = {
  [K in AiChatDraftKind]: { kind: K; form: AiChatDraftForms[K] };
}[AiChatDraftKind];

export type AiChatMessage = {
  id: string;
  role: AiChatRole;
  content: string;
  /** Odpověď se právě streamuje. */
  pending?: boolean;
  /** Chybová hláška místo odpovědi. */
  error?: boolean;
  /** Předvyplněné formuláře, které asistent v této odpovědi připravil. */
  drafts?: AiChatDraft[];
};

export type AiChatHistoryResponse = {
  messages: { role: AiChatRole; content: string }[];
};

/** Callbacky pro události SSE z `ai_chat/chat.php`. */
export type AiChatStreamHandlers = {
  onConversation: (id: string) => void;
  onDelta: (text: string) => void;
  onTool: (label: string) => void;
  /** Asistent připravil předvyplněný formulář. */
  onDraft: (draft: AiChatDraft) => void;
  /** Asistent změnil data uživatele (watchlist, achievementy). */
  onAction: (area: "watchlist" | "achievements") => void;
  onDone: () => void;
  onError: (message: string) => void;
};
