import { useState, type FC } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import {
  CheckCircle2,
  CircleDashed,
  DatabaseZap,
  FileText,
  Loader2,
  RefreshCw,
  SkipForward,
} from "lucide-react"
import { reindexAiChat } from "@/utils/api/aiChatService.ts"
import { crawlPublicPages } from "@/utils/functions/crawlPublicPages.ts"
import { toCzechDateFormat } from "@/utils/functions/dateFunctions.ts"
import type {
  AiChatCrawlProgress,
  AiChatReindexResponse,
} from "@/utils/types/aiChat.ts"
import { AiChatStatusNotices } from "@/components/aiChat/AiChatShared.tsx"
import {
  AI_CHAT_STATUS_KEY,
  useAiChatStatus,
} from "@/utils/hooks/useAiChatStatus.ts"
import { formatNumber } from "@/utils/functions/aiChatFormat.ts"
import { StatCard, StatCardSkeleton } from "@/components/StatCard.tsx"
import { Button } from "@/components/ui/button.tsx"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table.tsx"

const ProgressList: FC<{ items: AiChatCrawlProgress[] }> = ({ items }) => (
  <ul className="grid gap-1 rounded-lg border border-border bg-muted/30 p-3 text-sm sm:grid-cols-2">
    {items.map((item) => (
      <li key={item.path} className="flex items-center gap-2">
        {item.state === "ok" && (
          <CheckCircle2 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
        )}
        {item.state === "running" && (
          <Loader2 className="size-4 shrink-0 animate-spin text-muted-foreground" />
        )}
        {item.state === "pending" && (
          <CircleDashed className="size-4 shrink-0 text-muted-foreground" />
        )}
        {item.state === "skipped" && (
          <SkipForward className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
        )}
        <span className="font-mono text-xs">{item.path}</span>
        {item.detail && (
          <span className="truncate text-xs text-muted-foreground">
            {item.detail}
          </span>
        )}
      </li>
    ))}
  </ul>
)

/** AI asistent → Obsah webu: index veřejných stránek, ze kterého asistent odpovídá. */
export const AiChatContent: FC = () => {
  const queryClient = useQueryClient()
  const { data, isPending, isError } = useAiChatStatus()
  const [progress, setProgress] = useState<AiChatCrawlProgress[] | null>(null)
  const [lastResult, setLastResult] = useState<AiChatReindexResponse | null>(
    null
  )

  const reindex = useMutation({
    mutationFn: async () => {
      const paths = data?.crawlPaths ?? []
      setLastResult(null)
      const pages = await crawlPublicPages(paths, setProgress)
      if (pages.length === 0)
        throw new Error("Žádná stránka se nepodařila načíst")
      // Stránky, které v tomto průchodu chybí, se z indexu smažou jen když prošly všechny.
      return reindexAiChat(pages, pages.length === paths.length)
    },
    onSuccess: (result) => {
      setLastResult(result)
      void queryClient.invalidateQueries({ queryKey: AI_CHAT_STATUS_KEY })
      toast.success("Obsah pro AI asistenta je přeindexovaný")
    },
    onError: (error) =>
      toast.error(
        error instanceof Error ? error.message : "Přeindexování selhalo"
      ),
  })

  const index = data?.index

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Obsah webu</h1>
          <p className="max-w-3xl text-sm text-muted-foreground">
            Asistent má v promptu texty veřejných stránek. Po změně textů na
            webu je přeindexujte: stránky se projdou tady v prohlížeči (otevřou
            se skrytě a vezme se jejich text). Články a slovník se
            nepřeindexovávají, asistent je hledá přímo v databázi, takže vidí i
            nové a upravené položky hned.
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => reindex.mutate()}
          disabled={reindex.isPending || !data?.tablesExist}
        >
          {reindex.isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <RefreshCw className="size-4" />
          )}
          Přeindexovat web
        </Button>
      </header>

      <AiChatStatusNotices data={data} isError={isError} />

      <div className="grid gap-4 sm:grid-cols-2">
        {isPending ? (
          <>
            <StatCardSkeleton />
            <StatCardSkeleton />
          </>
        ) : (
          <>
            <StatCard
              title="Index webu"
              value={`${formatNumber(index?.total ?? 0)} stránek`}
              footer={
                index?.lastIndexedAt
                  ? `Naposledy ${toCzechDateFormat(index.lastIndexedAt)}`
                  : "Zatím neindexováno"
              }
              icon={FileText}
            />
            <StatCard
              title="Obsah v promptu"
              value={
                data?.prompt.embedded
                  ? `~${formatNumber(data.prompt.estimatedTokens)} tokenů`
                  : data?.prompt.builtAt
                    ? "Jen vyhledávání"
                    : "Nesestaveno"
              }
              footer={
                data?.prompt.embedded
                  ? "Celý obsah stránek jde do cachovaného promptu"
                  : data?.prompt.builtAt
                    ? `Nad ${formatNumber(data.config.sitePromptMaxTokens)} tokenů se obsah jen prohledává`
                    : "Spusťte „Přeindexovat web“"
              }
              icon={DatabaseZap}
            />
          </>
        )}
      </div>

      {progress && <ProgressList items={progress} />}
      {lastResult && (
        <p className="text-sm text-muted-foreground">
          {lastResult.crawl &&
            `Stránky webu: ${lastResult.crawl.imported} uloženo${lastResult.crawl.removed > 0 ? `, ${lastResult.crawl.removed} odstraněno` : ""}. `}
          V indexu je {lastResult.prompt.pages} stránek (~
          {formatNumber(lastResult.prompt.estimated_tokens)} tokenů),{" "}
          {lastResult.prompt.embedded
            ? "celý obsah jde do promptu."
            : "obsah je moc velký, asistent ho prohledává nástrojem."}
        </p>
      )}

      <div className="rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Stránka</TableHead>
              <TableHead className="w-24 text-right">Znaků</TableHead>
              <TableHead className="w-44">Aktualizováno</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {!index || index.pages.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={3}
                  className="py-8 text-center text-muted-foreground"
                >
                  {isPending
                    ? "Načítání..."
                    : "Index je prázdný. Spusťte „Přeindexovat web“."}
                </TableCell>
              </TableRow>
            ) : (
              index.pages.map((page) => (
                <TableRow key={page.url}>
                  <TableCell className="max-w-0">
                    <p className="truncate text-sm font-medium">
                      {page.title || page.url}
                    </p>
                    <a
                      href={page.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block truncate font-mono text-xs text-muted-foreground hover:underline"
                    >
                      {page.url}
                    </a>
                  </TableCell>
                  <TableCell className="text-right font-mono text-sm">
                    {formatNumber(page.chars)}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {toCzechDateFormat(page.updated_at)}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
