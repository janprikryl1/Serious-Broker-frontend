import type { FC } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import axios from "axios"
import { Loader2, RefreshCw } from "lucide-react"
import {
  getAiChatMarketBrief,
  refreshAiChatMarketBrief,
} from "@/utils/api/aiChatService.ts"
import { toCzechDateFormat } from "@/utils/functions/dateFunctions.ts"
import type { AiChatMarketBriefStatus } from "@/utils/types/aiChat.ts"
import { Notice } from "@/components/aiChat/AiChatShared.tsx"
import { Button } from "@/components/ui/button.tsx"

const MARKET_BRIEF_KEY = ["admin", "aiChat", "marketBrief"]

/**
 * AI asistent → Denní přehled trhu: komentář AI ke kartě Nálada trhu
 * (Fear & Greed) na webu a pro chat. Generuje ho první návštěvník dne;
 * tady jde vygenerovat znovu (např. po velké zprávě).
 */
export const AiChatMarketBrief: FC = () => {
  const queryClient = useQueryClient()
  const query = useQuery<AiChatMarketBriefStatus>({
    queryKey: MARKET_BRIEF_KEY,
    queryFn: getAiChatMarketBrief,
  })
  const mutation = useMutation({
    mutationFn: refreshAiChatMarketBrief,
    onSuccess: () => {
      toast.success("Přehled trhu je vygenerovaný")
      void queryClient.invalidateQueries({ queryKey: MARKET_BRIEF_KEY })
    },
    onError: (error) =>
      toast.error(
        axios.isAxiosError(error) && error.response?.data?.message
          ? String(error.response.data.message)
          : "Přehled se nepodařilo vygenerovat"
      ),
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
            chat. Vygeneruje ho první návštěvník dne a hledá k němu aktuality na
            webu. Po velké zprávě ho můžete vygenerovat znovu.
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={() => mutation.mutate()}
          disabled={mutation.isPending || data?.available === false}
        >
          {mutation.isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <RefreshCw className="size-4" />
          )}
          {mutation.isPending ? "Generuji…" : "Vygenerovat znovu"}
        </Button>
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
          <p className="text-muted-foreground">
            Vygenerováno {toCzechDateFormat(brief.generated_at)} · index{" "}
            {brief.index.value} · {brief.model} · hledání na webu:{" "}
            {brief.usage.web_searches}
            {brief.cost !== null &&
              ` · cena $${brief.cost.toLocaleString("cs-CZ", { maximumFractionDigits: 4 })}`}
          </p>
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
        </section>
      ) : (
        query.isSuccess && (
          <p className="text-sm text-muted-foreground">
            Dnešní přehled zatím není. Vygeneruje se při první návštěvě webu
            nebo tlačítkem výše.
          </p>
        )
      )}
    </div>
  )
}
