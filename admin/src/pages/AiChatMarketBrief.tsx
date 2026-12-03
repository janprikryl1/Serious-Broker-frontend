import { type FC, useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import axios from "axios"
import { Loader2, Pencil, RefreshCw } from "lucide-react"
import {
  getAiChatMarketBrief,
  refreshAiChatMarketBrief,
  saveAiChatMarketBrief,
  saveAiChatMarketFeeds,
} from "@/utils/api/aiChatService.ts"
import { toCzechDateFormat } from "@/utils/functions/dateFunctions.ts"
import type {
  AiChatMarketBrief as Brief,
  AiChatMarketBriefStatus,
  AiChatMarketFeedCheck,
} from "@/utils/types/aiChat.ts"
import { Notice } from "@/components/aiChat/AiChatShared.tsx"
import { MarketBriefEditor } from "@/components/aiChat/MarketBriefEditor.tsx"
import { MarketFeedsEditor } from "@/components/aiChat/MarketFeedsEditor.tsx"
import { Button } from "@/components/ui/button.tsx"

const MARKET_BRIEF_KEY = ["admin", "aiChat", "marketBrief"]

const errorMessage = (error: unknown, fallback: string) =>
  axios.isAxiosError(error) && error.response?.data?.message
    ? String(error.response.data.message)
    : fallback

/** Údaje o vygenerování: kdy, model, zdroj zpráv, cena a případná ruční úprava. */
const briefMeta = (brief: Brief) => {
  const parts = [
    `Vygenerováno ${toCzechDateFormat(brief.generated_at)}`,
    `index ${brief.index.value}`,
    brief.model,
    brief.usage.news_articles !== undefined
      ? `článků z RSS: ${brief.usage.news_articles}`
      : `hledání na webu: ${brief.usage.web_searches}`,
  ]
  if (brief.cost !== null) {
    parts.push(
      `cena $${brief.cost.toLocaleString("cs-CZ", { maximumFractionDigits: 4 })}`
    )
  }
  if (brief.edited_at) {
    parts.push(`ručně upraveno ${toCzechDateFormat(brief.edited_at)}`)
  }
  return parts.join(" · ")
}

/**
 * AI asistent → Denní přehled trhu: komentář AI ke kartě Nálada trhu
 * (Fear & Greed) na webu a pro chat. Generuje ho první návštěvník dne;
 * tady jde vygenerovat znovu, ručně upravit a změnit RSS zdroje zpráv.
 */
export const AiChatMarketBrief: FC = () => {
  const queryClient = useQueryClient()
  const [editing, setEditing] = useState(false)
  const [feedCheck, setFeedCheck] = useState<AiChatMarketFeedCheck[] | null>(null)
  const query = useQuery<AiChatMarketBriefStatus>({
    queryKey: MARKET_BRIEF_KEY,
    queryFn: getAiChatMarketBrief,
  })
  const invalidate = () =>
    void queryClient.invalidateQueries({ queryKey: MARKET_BRIEF_KEY })

  const refresh = useMutation({
    mutationFn: refreshAiChatMarketBrief,
    onSuccess: () => {
      toast.success("Přehled trhu je vygenerovaný")
      setEditing(false)
      invalidate()
    },
    onError: (error) =>
      toast.error(errorMessage(error, "Přehled se nepodařilo vygenerovat")),
  })
  const saveBrief = useMutation({
    mutationFn: saveAiChatMarketBrief,
    onSuccess: (res) => {
      toast.success(res.message)
      setEditing(false)
      invalidate()
    },
    onError: (error) =>
      toast.error(errorMessage(error, "Úpravy se nepodařilo uložit")),
  })
  const saveFeeds = useMutation({
    mutationFn: saveAiChatMarketFeeds,
    onSuccess: (res) => {
      const failed = res.check.filter((c) => c.error).length
      if (failed > 0) {
        toast.warning(`${res.message} ${failed} z ${res.check.length} zdrojů se nepodařilo načíst.`)
      } else {
        toast.success(res.message)
      }
      setFeedCheck(res.check)
      invalidate()
    },
    onError: (error) =>
      toast.error(errorMessage(error, "Zdroje se nepodařilo uložit")),
  })

  const data = query.data
  const brief = data?.brief

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Denní přehled trhu</h1>
          <p className="max-w-3xl text-sm text-muted-foreground">
            Komentář AI ke kartě Nálada trhu (Fear &amp; Greed) na webu a pro
            chat. Vygeneruje ho první návštěvník dne ze zpráv z RSS zdrojů níže.
            Po velké zprávě ho můžete vygenerovat znovu nebo ho ručně upravit.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {brief && !editing && (
            <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
              <Pencil className="size-4" />
              Upravit
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              if (
                brief?.edited_at &&
                !window.confirm("Nové vygenerování přepíše ruční úpravy. Pokračovat?")
              ) {
                return
              }
              refresh.mutate()
            }}
            disabled={refresh.isPending || saveBrief.isPending || data?.available === false}
          >
            {refresh.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <RefreshCw className="size-4" />
            )}
            {refresh.isPending ? "Generuji…" : "Vygenerovat znovu"}
          </Button>
        </div>
      </header>

      {query.isError && (
        <Notice tone="error">Přehled se nepodařilo načíst.</Notice>
      )}
      {data?.available === false && (
        <Notice>
          Přehled je vypnutý (AI_MARKET_BRIEF, AI_CHAT_ENABLED nebo chybí API
          klíč).
        </Notice>
      )}
      {data?.lastFailure && !brief && (
        <Notice tone="error">
          Poslední pokus selhal: {data.lastFailure.error}
        </Notice>
      )}

      {query.isPending && (
        <div className="h-48 animate-pulse rounded-lg border border-border bg-muted/40" />
      )}

      {brief ? (
        <section className="space-y-4 rounded-lg border border-border bg-card p-5 text-sm">
          <p className="text-muted-foreground">{briefMeta(brief)}</p>
          {editing ? (
            <MarketBriefEditor
              initial={brief.brief}
              saving={saveBrief.isPending}
              onSave={(draft) => saveBrief.mutate(draft)}
              onCancel={() => setEditing(false)}
            />
          ) : (
            <>
              <p>{brief.brief.cs.summary}</p>
              <div className="grid gap-4 md:grid-cols-2">
                {(
                  [
                    ["Může náladu zlepšit", brief.brief.cs.positives],
                    ["Může náladu zhoršit", brief.brief.cs.negatives],
                  ] as const
                ).map(([title, items]) => (
                  <div key={title} className="min-w-0 space-y-2">
                    <h2 className="text-base font-semibold">{title}</h2>
                    {items.length === 0 ? (
                      <p className="text-muted-foreground">Nic se zdrojem.</p>
                    ) : (
                      <ul className="space-y-2">
                        {items.map((item) => (
                          <li key={item.source_url + item.title}>
                            <span className="font-medium">{item.title}</span> –{" "}
                            {item.text}{" "}
                            <a
                              href={item.source_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="break-all underline"
                            >
                              {item.source_title}
                            </a>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      ) : (
        query.isSuccess && (
          <p className="text-sm text-muted-foreground">
            Dnešní přehled zatím není. Vygeneruje se při první návštěvě webu
            nebo tlačítkem výše.
          </p>
        )
      )}

      {data && (
        <MarketFeedsEditor
          feeds={data.feeds}
          custom={data.feedsCustom}
          saving={saveFeeds.isPending}
          check={feedCheck}
          onSave={(feeds) => saveFeeds.mutate(feeds)}
        />
      )}
    </div>
  )
}
