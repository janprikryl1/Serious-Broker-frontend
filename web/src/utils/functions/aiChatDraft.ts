import type { Location } from "react-router-dom";
import type { AiChatDraft, AiChatDraftKind, AiChatDraftForms } from "../types/aiChat.ts";

/**
 * Událost na `window`, když AI asistent změnil data uživatele (watchlist,
 * achievementy). Stránky s těmito daty si je při ní načtou znovu.
 */
export const AI_CHAT_DATA_CHANGED_EVENT = "sb:ai-chat-data-changed";

export type AiChatDataChangedDetail = { area: "watchlist" | "achievements" };

export const onAiChatDataChanged = (
  area: AiChatDataChangedDetail["area"],
  handler: () => void,
): (() => void) => {
  const listener = (event: Event) => {
    if ((event as CustomEvent<AiChatDataChangedDetail>).detail?.area === area) handler();
  };
  window.addEventListener(AI_CHAT_DATA_CHANGED_EVENT, listener);
  return () => window.removeEventListener(AI_CHAT_DATA_CHANGED_EVENT, listener);
};

/** Událost na `window`: otevři AI asistenta a rovnou pošli dotaz (např. z karty nálady trhu). */
export const AI_CHAT_OPEN_EVENT = "sb:ai-chat-open";

export type AiChatOpenDetail = { prompt: string };

export const openAiChat = (prompt: string) => {
  const detail: AiChatOpenDetail = { prompt };
  window.dispatchEvent(new CustomEvent(AI_CHAT_OPEN_EVENT, { detail }));
};

/** Stránka s formulářem, který AI asistent předvyplní. */
export const AI_CHAT_DRAFT_PATHS: Record<AiChatDraftKind, string> = {
  portfolio: "/profile/edit_my_portfolio",
  investment_plan: "/profile/edit_investment_plan",
  traffic_light: "/profile/my_traffic_lights",
};

/** Stav navigace (`location.state`), se kterým widget otevře formulář. */
export type AiChatDraftLocationState = { aiDraft?: AiChatDraft };

/**
 * Předvyplněná data formuláře z `location.state`, pokud je tam koncept
 * daného druhu. Nic se z nich samo neukládá - uživatel formulář zkontroluje
 * a uloží běžným tlačítkem.
 */
export const readAiChatDraft = <K extends AiChatDraftKind>(
  location: Location,
  kind: K,
): AiChatDraftForms[K] | null => {
  const draft = (location.state as AiChatDraftLocationState | null)?.aiDraft;
  return draft && draft.kind === kind ? (draft.form as AiChatDraftForms[K]) : null;
};
