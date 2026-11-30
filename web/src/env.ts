// export const backendUrl = "http://localhost/bakalarka_backend/";//"https://localhost/bakalarka_backend";
export const backendUrl = "https://api.serious.broker/";//"http://localhost:8000/";//

/**
 * AI asistent (plovoucí chat vpravo dole). Backend ho vypíná přepínačem
 * AI_CHAT_ENABLED v .env API; `enabled` tady jen schová widget ve frontendu.
 */
export const aiChatConfig = {
    enabled: true,
    /** Element s hlavním obsahem stránky, jehož text se posílá jako kontext (bez navigace a patičky). */
    contentSelector: "main",
    /** Max. délka textu stránky posílaného s dotazem (backend ho stejně ořízne na AI_CHAT_PAGE_TEXT_MAX). */
    maxPageText: 2500,
    /** Max. délka zprávy uživatele - musí odpovídat AI_CHAT_MAX_MESSAGE_LENGTH na backendu. */
    maxMessageLength: 2000,
};
