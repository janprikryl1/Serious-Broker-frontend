import type { FC, ReactNode } from "react"
import { AlertTriangle } from "lucide-react"
import type { AiChatStatus } from "@/utils/types/aiChat.ts"
import { cn } from "@/lib/utils.ts"

/** Společné prvky podstránek AI asistenta (Přehled, Obsah webu, Historie). */

export const Notice: FC<{
  tone?: "warning" | "error"
  children: ReactNode
}> = ({ tone = "warning", children }) => (
  <div
    className={cn(
      "flex items-start gap-2 rounded-lg border px-4 py-3 text-sm",
      tone === "error"
        ? "border-destructive/40 bg-destructive/10 text-destructive dark:text-red-400"
        : "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300"
    )}
  >
    <AlertTriangle className="mt-0.5 size-4 shrink-0" />
    <div className="min-w-0 wrap-anywhere">{children}</div>
  </div>
)

/** Upozornění na chybějící migraci, klíč nebo vypnutý chat - na všech podstránkách stejně. */
export const AiChatStatusNotices: FC<{
  data: AiChatStatus | undefined
  isError: boolean
}> = ({ data, isError }) => (
  <>
    {isError && (
      <Notice tone="error">Stav AI asistenta se nepodařilo načíst.</Notice>
    )}
    {data && !data.tablesExist && (
      <Notice tone="error">
        Chybí databázové tabulky. Spusťte migraci{" "}
        <code>docs/migrations/2026-11-30_ai_chat.sql</code>.
      </Notice>
    )}
    {data && !data.config.apiKeyConfigured && (
      <Notice>
        V <code>.env</code> API chybí <code>ANTHROPIC_API_KEY</code> - asistent
        nemůže odpovídat.
      </Notice>
    )}
    {data && !data.config.enabled && (
      <Notice>
        Asistent je vypnutý (<code>AI_CHAT_ENABLED</code> v <code>.env</code>{" "}
        API). Widget na webu vrací hlášku o vypnutí.
      </Notice>
    )}
  </>
)
