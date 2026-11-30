import {
  type CSSProperties,
  type FC,
  type FormEvent,
  type KeyboardEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";
import { aiChatConfig } from "../../env.ts";
import { getAiChatHistory, streamAiChat } from "../../utils/api/aiChatService.ts";
import { useUserContext } from "../../utils/providers/providerUser.tsx";
import {
  AI_CHAT_DATA_CHANGED_EVENT,
  AI_CHAT_OPEN_EVENT,
  type AiChatDataChangedDetail,
  type AiChatOpenDetail,
} from "../../utils/functions/aiChatDraft.ts";
import type { AiChatMessage } from "../../utils/types/aiChat.ts";
import { AiChatDraftCard } from "./AiChatDraftCard.tsx";
import { AiChatMarkdown } from "./AiChatMarkdown.tsx";
import { getAiChatSuggestions } from "./suggestions.ts";
import { collectPageContext } from "./pageContext.ts";

/** Konverzace přežije přechod mezi stránkami i reload, ale ne zavření karty. */
const STORAGE_KEY = "sb_ai_chat_conversation";

/** Na mobilu je chat bottom sheet, který jde zavřít stažením dolů. */
const MOBILE_QUERY = "(max-width: 575.98px)";
/** Stažení o víc než tolik px (nebo rychlé švihnutí) sheet zavře, jinak se vrátí. */
const DRAG_CLOSE_DISTANCE = 120;
const DRAG_CLOSE_VELOCITY = 0.5; // px/ms

let messageCounter = 0;
const newId = () => `m${Date.now()}-${messageCounter++}`;

/**
 * Plovoucí AI asistent vpravo dole. Odpovědi streamuje z `ai_chat/chat.php`
 * (SSE), s každou zprávou posílá kontext aktuální stránky. Přihlášený uživatel
 * se pozná podle tokenu v localStorage, stejně jako u ostatních API volání.
 */
export const AiChatWidget: FC = () => {
  const { t } = useTranslation();
  const { user } = useUserContext();
  // Nabízené dotazy se mění podle stránky (kryptoměna, index, portfolio…).
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [maximized, setMaximized] = useState(false);
  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [toolLabel, setToolLabel] = useState<string | null>(null);
  const [historyLoaded, setHistoryLoaded] = useState(false);

  const panelId = useId();
  const titleId = useId();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const [dragOffset, setDragOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{ startY: number; lastY: number; lastTime: number; velocity: number } | null>(null);

  useEffect(
    () => () => {
      abortRef.current?.abort();
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    },
    [],
  );

  // Po otevření obnov konverzaci (jednou) a dej fokus do pole.
  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    if (historyLoaded) return;
    setHistoryLoaded(true);
    const conversationId = sessionStorage.getItem(STORAGE_KEY);
    if (!conversationId) return;
    getAiChatHistory(conversationId)
      .then((response) => {
        const restored = response.data.messages.map((m) => ({ id: newId(), role: m.role, content: m.content }));
        setMessages((current) => (current.length === 0 ? restored : current));
      })
      .catch(() => {
        // Historie je jen pohodlí - bez ní chat funguje dál.
      });
  }, [open, historyLoaded]);

  // Drž poslední zprávu v zorném poli při otevření i při streamování.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the effect must re-run whenever a message, the status, or open changes
  useEffect(() => {
    if (!open) return;
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages, toolLabel, open]);

  // Po zavření vrať fokus na tlačítko. Až po překreslení: na mobilu je tlačítko
  // skryté, dokud je panel v DOM, a skrytý prvek fokus nepřijme.
  const restoreFocusRef = useRef(false);
  useEffect(() => {
    if (!open && restoreFocusRef.current) {
      restoreFocusRef.current = false;
      toggleRef.current?.focus();
    }
  }, [open]);

  const openChat = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setClosing(false);
    setDragOffset(0);
    setOpen(true);
  }, []);

  // Jiná část webu (např. karta nálady trhu) otevře chat s hotovým dotazem.
  useEffect(() => {
    const onOpen = (event: Event) => {
      const prompt = (event as CustomEvent<AiChatOpenDetail>).detail?.prompt;
      openChat();
      if (!prompt) return;
      setInput(prompt);
      // Odeslat až po vykreslení panelu s formulářem.
      setTimeout(() => inputRef.current?.form?.requestSubmit(), 50);
    };
    window.addEventListener(AI_CHAT_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(AI_CHAT_OPEN_EVENT, onOpen);
  }, [openChat]);

  const close = useCallback(() => {
    if (!open || closing) return;
    restoreFocusRef.current = true;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setOpen(false);
      return;
    }
    setClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      setClosing(false);
      setDragOffset(0);
      setOpen(false);
    }, 200);
  }, [open, closing]);

  /** Po přechodu na jinou stránku (odkaz, formulář) na mobilu zavři sheet, ať je stránka vidět. */
  const closeOnMobile = () => {
    if (window.matchMedia(MOBILE_QUERY).matches) close();
  };

  // Stažení sheetu za hlavičku (úchyt, titulek) dolů. Tlačítka v hlavičce gesto nespouští.
  const onDragStart = (event: PointerEvent<HTMLElement>) => {
    if (closing || !window.matchMedia(MOBILE_QUERY).matches) return;
    if ((event.target as HTMLElement).closest("button")) return;
    dragRef.current = { startY: event.clientY, lastY: event.clientY, lastTime: event.timeStamp, velocity: 0 };
    try {
      // Tažení pokračuje i mimo hlavičku; bez capture gesto funguje taky, jen méně plynule.
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // neplatný pointerId (např. syntetická událost) - ignorovat
    }
    setDragging(true);
  };

  const onDragMove = (event: PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const elapsed = Math.max(1, event.timeStamp - drag.lastTime);
    drag.velocity = (event.clientY - drag.lastY) / elapsed;
    drag.lastY = event.clientY;
    drag.lastTime = event.timeStamp;
    setDragOffset(Math.max(0, event.clientY - drag.startY));
  };

  const onDragEnd = (event: PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;
    setDragging(false);
    const offset = Math.max(0, event.clientY - drag.startY);
    if (offset > DRAG_CLOSE_DISTANCE || (offset > 30 && drag.velocity > DRAG_CLOSE_VELOCITY)) {
      close();
    } else {
      setDragOffset(0);
    }
  };

  const updateAssistant = (id: string, change: (message: AiChatMessage) => AiChatMessage) => {
    setMessages((current) => current.map((m) => (m.id === id ? change(m) : m)));
  };

  const send = async (event?: FormEvent) => {
    event?.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    if (text.length > aiChatConfig.maxMessageLength) return;

    const assistantId = newId();
    setMessages((current) => [
      ...current,
      { id: newId(), role: "user", content: text },
      { id: assistantId, role: "assistant", content: "", pending: true },
    ]);
    setInput("");
    setBusy(true);
    setToolLabel(null);

    const controller = new AbortController();
    abortRef.current = controller;
    const genericError = t("The assistant is not available right now. Please try again later.");

    try {
      await streamAiChat(
        { message: text, conversation_id: sessionStorage.getItem(STORAGE_KEY), page: collectPageContext() },
        {
          onConversation: (id) => sessionStorage.setItem(STORAGE_KEY, id),
          onDelta: (delta) => {
            setToolLabel(null);
            updateAssistant(assistantId, (m) => ({ ...m, content: m.content + delta }));
          },
          onTool: (label) => setToolLabel(label),
          onDraft: (draft) => updateAssistant(assistantId, (m) => ({ ...m, drafts: [...(m.drafts ?? []), draft] })),
          onAction: (area) => {
            const detail: AiChatDataChangedDetail = { area };
            window.dispatchEvent(new CustomEvent(AI_CHAT_DATA_CHANGED_EVENT, { detail }));
          },
          onDone: () => updateAssistant(assistantId, (m) => ({ ...m, pending: false })),
          onError: (message) =>
            updateAssistant(assistantId, (m) =>
              m.content
                ? { ...m, pending: false, content: `${m.content}\n\n${message}`, error: true }
                : { ...m, pending: false, content: message, error: true },
            ),
        },
        controller.signal,
        genericError,
      );
    } catch {
      if (!controller.signal.aborted) {
        updateAssistant(assistantId, (m) => ({ ...m, pending: false, content: m.content || genericError, error: true }));
      }
    } finally {
      setBusy(false);
      setToolLabel(null);
      abortRef.current = null;
      inputRef.current?.focus();
    }
  };

  const onInputKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void send();
    }
  };

  const startNewConversation = () => {
    abortRef.current?.abort();
    sessionStorage.removeItem(STORAGE_KEY);
    setMessages([]);
    inputRef.current?.focus();
  };

  // Vypnuté globálně, nebo si ho přihlášený uživatel skryl v profilu.
  if (!aiChatConfig.enabled || user?.ai_chat_hidden) return null;

  const tooLong = input.length > aiChatConfig.maxMessageLength;

  return (
    <div className="ai-chat" data-ai-chat-ignore="">
      {open && (
        <div
          className={`ai-chat__backdrop${closing ? " ai-chat__backdrop--closing" : ""}`}
          style={dragOffset > 0 && !closing ? { opacity: Math.max(0.2, 1 - dragOffset / 500) } : undefined}
          onClick={close}
          aria-hidden="true"
        />
      )}
      {open && (
        <section
          id={panelId}
          className={`ai-chat__panel${maximized ? " ai-chat__panel--maximized" : ""}${closing ? " ai-chat__panel--closing" : ""}${dragging ? " ai-chat__panel--dragging" : ""}`}
          // Posun při tažení; zavírací animace na něj naváže (--ai-chat-drag-offset v @keyframes).
          style={
            dragOffset > 0
              ? ({ transform: `translateY(${dragOffset}px)`, "--ai-chat-drag-offset": `${dragOffset}px` } as CSSProperties)
              : undefined
          }
          role="dialog"
          aria-modal="false"
          aria-labelledby={titleId}
          onKeyDown={(event) => {
            if (event.key === "Escape") close();
          }}
        >
          <header
            className="ai-chat__header"
            onPointerDown={onDragStart}
            onPointerMove={onDragMove}
            onPointerUp={onDragEnd}
            onPointerCancel={onDragEnd}
          >
            <div className="ai-chat__handle" aria-hidden="true" />
            <h2 id={titleId} className="ai-chat__title">
              {t("AI assistant")}
            </h2>
            <div className="ai-chat__header-actions">
              {messages.length > 0 && (
                <button
                  type="button"
                  className="ai-chat__icon-button"
                  onClick={startNewConversation}
                  disabled={busy}
                  aria-label={t("New chat")}
                  title={t("New chat")}
                >
                  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
                    <path
                      d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18.375 2.625a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4Z"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              )}
              <button
                type="button"
                className="ai-chat__icon-button ai-chat__maximize"
                onClick={() => setMaximized((current) => !current)}
                aria-label={maximized ? t("Restore chat size") : t("Maximize chat")}
                title={maximized ? t("Restore chat size") : t("Maximize chat")}
              >
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
                  {maximized ? (
                    <path
                      d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  ) : (
                    <path
                      d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                </svg>
              </button>
              <button type="button" className="ai-chat__icon-button" onClick={close} aria-label={t("Close chat")}>
                <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
                  <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          </header>

          <p className="ai-chat__disclaimer">
            {t("Answers are provided by an AI assistant. This is not investment advice. Answers may contain errors.")}
          </p>

          <div
            ref={listRef}
            className="ai-chat__messages"
            role="log"
            aria-live="polite"
            aria-relevant="additions text"
            aria-busy={busy}
            tabIndex={0}
          >
            {messages.length === 0 && (
              <div className="ai-chat__empty">
                <p className="ai-chat__empty-heading">{t("Try asking for example:")}</p>
                <div className="ai-chat__suggestions">
                  {getAiChatSuggestions(location.pathname, t, user !== undefined).map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      className="ai-chat__suggestion"
                      onClick={() => {
                        setInput(suggestion);
                        // Odeslat rovnou po kliknutí.
                        setTimeout(() => {
                          inputRef.current?.form?.requestSubmit();
                        }, 0);
                      }}
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((message) => (
              <div
                key={message.id}
                className={`ai-chat__message ai-chat__message--${message.role}${message.error ? " ai-chat__message--error" : ""}`}
              >
                <span className="visually-hidden">{message.role === "user" ? t("You") : t("AI assistant")}: </span>
                {message.role === "assistant" ? (
                  message.content || message.drafts?.length ? (
                    <>
                      {message.content && <AiChatMarkdown text={message.content} onNavigate={closeOnMobile} />}
                      {message.drafts?.map((draft, index) => (
                        // biome-ignore lint/suspicious/noArrayIndexKey: drafts of one message are only ever appended
                        <AiChatDraftCard key={index} draft={draft} onOpen={closeOnMobile} />
                      ))}
                    </>
                  ) : (
                    <span className="ai-chat__typing" role="status" aria-label={t("The assistant is typing")}>
                      <span />
                      <span />
                      <span />
                    </span>
                  )
                ) : (
                  <p>{message.content}</p>
                )}
              </div>
            ))}
            {toolLabel && (
              <p className="ai-chat__status" role="status">
                {toolLabel}
              </p>
            )}
          </div>

          <form className="ai-chat__form" onSubmit={send}>
            <label htmlFor={`${panelId}-input`} className="visually-hidden">
              {t("Your message")}
            </label>
            <textarea
              id={`${panelId}-input`}
              ref={inputRef}
              className="ai-chat__input"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={onInputKeyDown}
              placeholder={t("Write a question…")}
              rows={1}
              maxLength={aiChatConfig.maxMessageLength + 100}
              aria-invalid={tooLong}
              aria-describedby={tooLong ? `${panelId}-too-long` : undefined}
            />
            <button
              type="submit"
              className="ai-chat__send"
              disabled={busy || !input.trim() || tooLong}
              aria-label={t("Send")}
              title={t("Send")}
            >
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
                <path
                  d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7Z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
            {tooLong && (
              <p id={`${panelId}-too-long`} className="ai-chat__error-text">
                {t("The message is too long (max. {{count}} characters).", { count: aiChatConfig.maxMessageLength })}
              </p>
            )}
          </form>
        </section>
      )}

      <button
        ref={toggleRef}
        type="button"
        className="ai-chat__toggle"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={open ? t("Close chat") : t("Open AI assistant")}
        onClick={() => (open ? close() : openChat())}
      >
        <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" focusable="false">
          {open ? (
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          ) : (
            <path
              d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.2 3.6c-.5.4-1.3.1-1.3-.6V16A2.5 2.5 0 0 1 4 13.5z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          )}
        </svg>
      </button>
    </div>
  );
};
