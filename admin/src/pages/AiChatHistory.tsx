import { useState, type FC, type FormEvent } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as ChartTooltip,
  XAxis,
  YAxis,
} from "recharts"
import {
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  MessageCircleQuestion,
  MessageSquareX,
  Search,
  Trash2,
  UserCheck,
} from "lucide-react"
import {
  getAiChatConversation,
  getAiChatConversations,
  getAiChatHistory,
  purgeAiChatConversations,
} from "@/utils/api/aiChatService.ts"
import { toCzechDateFormat } from "@/utils/functions/dateFunctions.ts"
import type {
  AiChatConversationDetail,
  AiChatConversationList,
  AiChatDailyUsage,
  AiChatHistory as AiChatHistoryData,
} from "@/utils/types/aiChat.ts"
import { AiChatStatusNotices } from "@/components/aiChat/AiChatShared.tsx"
import {
  AI_CHAT_STATUS_KEY,
  useAiChatStatus,
} from "@/utils/hooks/useAiChatStatus.ts"
import { formatNumber, formatUsd } from "@/utils/functions/aiChatFormat.ts"
import { StatCard, StatCardSkeleton } from "@/components/StatCard.tsx"
import { Badge } from "@/components/ui/badge.tsx"
import { Button } from "@/components/ui/button.tsx"
import { Input } from "@/components/ui/input.tsx"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.tsx"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table.tsx"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.tsx"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog.tsx"
import { cn } from "@/lib/utils.ts"

const HISTORY_KEY = ["admin", "aiChat", "history"]
const DAY_OPTIONS = [7, 30, 90, 365]
const APPROX_USD_TO_CZK = 22.4

/** "2026-11-30" → "30. 11." */
const shortDay = (day: string) => {
  const [, month, date] = day.split("-")
  return `${Number(date)}. ${Number(month)}.`
}

/** Nástroje jedné odpovědi seskupené podle názvu: [["get_coin_detail", 2], ...] */
const countTools = (tools: string[]): [string, number][] => {
  const counts = new Map<string, number>()
  for (const tool of tools) counts.set(tool, (counts.get(tool) ?? 0) + 1)
  return [...counts.entries()]
}

const DailyTooltip: FC<{
  active?: boolean
  payload?: { payload: AiChatDailyUsage }[]
}> = ({ active, payload }) => {
  if (!active || !payload?.length) return null
  const day = payload[0].payload
  return (
    <div className="rounded-md border border-border bg-popover px-3 py-2 text-xs shadow-md">
      <p className="font-medium">{toCzechDateFormat(day.day)}</p>
      <p>Dotazy: {formatNumber(day.questions)}</p>
      {day.unanswered > 0 && (
        <p className="text-destructive dark:text-red-400">
          Bez odpovědi: {formatNumber(day.unanswered)}
        </p>
      )}
      <p>Odhad nákladů: {formatUsd(day.cost)} · přibližně {(day.cost * APPROX_USD_TO_CZK).toLocaleString("cs-CZ", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Kč</p>
    </div>
  )
}

/** Detail jedné konverzace: dotazy a odpovědi, použité nástroje, model a cena odpovědi. */
const ConversationDialog: FC<{ id: string | null; onClose: () => void }> = ({
  id,
  onClose,
}) => {
  const { data, isPending, isError } = useQuery<AiChatConversationDetail>({
    queryKey: ["admin", "aiChat", "conversation", id],
    queryFn: () => getAiChatConversation(id as string),
    enabled: id !== null,
  })

  return (
    <Dialog open={id !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Konverzace</DialogTitle>
          <DialogDescription>
            {data
              ? `${toCzechDateFormat(data.created_at)} · ${data.signed_in ? "přihlášený uživatel" : "nepřihlášený návštěvník"} · ${data.messages.length} zpráv`
              : "Načítání..."}
          </DialogDescription>
        </DialogHeader>
        {isError && (
          <p className="text-sm text-destructive">
            Konverzaci se nepodařilo načíst.
          </p>
        )}
        {isPending && id !== null && (
          <div className="h-40 animate-pulse rounded-lg bg-muted/40" />
        )}
        <div className="space-y-3">
          {data?.messages.map((message, index) => (
            <div
              // biome-ignore lint/suspicious/noArrayIndexKey: messages of one conversation never reorder
              key={index}
              className={cn(
                "rounded-lg border px-3 py-2 text-sm",
                message.role === "user"
                  ? "ml-8 border-primary/30 bg-primary/10"
                  : "mr-8 border-border bg-muted/30"
              )}
            >
              <p className="mb-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                <span className="font-medium text-foreground">
                  {message.role === "user" ? "Dotaz" : "Odpověď"}
                </span>
                <span>{toCzechDateFormat(message.created_at)}</span>
                {message.role === "user" && message.page_url && (
                  <span className="truncate font-mono">{message.page_url}</span>
                )}
                {message.role === "assistant" && message.model && (
                  <span className="font-mono">{message.model}</span>
                )}
                {message.role === "assistant" && (
                  <span>{formatUsd(message.cost)}</span>
                )}
              </p>
              <p className="wrap-anywhere whitespace-pre-wrap">
                {message.content}
              </p>
              {message.tools_used.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {countTools(message.tools_used).map(([tool, calls]) => (
                    <Badge
                      key={tool}
                      variant="outline"
                      className="font-mono text-[10px]"
                    >
                      {tool}
                      {calls > 1 ? ` ×${calls}` : ""}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}

/** AI asistent → Historie: využití v čase, odhad nákladů a uložené konverzace. */
export const AiChatHistory: FC = () => {
  const queryClient = useQueryClient()
  const status = useAiChatStatus()
  const [days, setDays] = useState(30)
  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState("")
  const [search, setSearch] = useState("")
  const [openId, setOpenId] = useState<string | null>(null)
  const [isPurgeOpen, setIsPurgeOpen] = useState(false)

  const history = useQuery<AiChatHistoryData>({
    queryKey: [...HISTORY_KEY, days],
    queryFn: () => getAiChatHistory(days),
    enabled: status.data?.tablesExist === true,
  })
  const conversations = useQuery<AiChatConversationList>({
    queryKey: [...HISTORY_KEY, "conversations", page, search],
    queryFn: () => getAiChatConversations(page, search),
    enabled: status.data?.tablesExist === true,
  })

  const purge = useMutation({
    mutationFn: purgeAiChatConversations,
    onSuccess: (res) => {
      toast.success(res.message)
      setIsPurgeOpen(false)
      void queryClient.invalidateQueries({ queryKey: HISTORY_KEY })
      void queryClient.invalidateQueries({ queryKey: AI_CHAT_STATUS_KEY })
    },
    onError: () => toast.error("Mazání se nepodařilo"),
  })

  const submitSearch = (event: FormEvent) => {
    event.preventDefault()
    setPage(1)
    setSearch(searchInput.trim())
  }

  const totals = history.data?.totals
  const unanswered = totals ? Math.max(0, totals.questions - totals.answers) : 0
  const list = conversations.data
  const totalPages = list
    ? Math.max(1, Math.ceil(list.total / list.pageSize))
    : 1
  const retentionDays = status.data?.config.retentionDays ?? 90

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Historie</h1>
          <p className="max-w-3xl text-sm text-muted-foreground">
            Využití asistenta, odhad nákladů a uložené konverzace. U konverzací
            se nezobrazuje, kdo je vedl - jen jestli byl přihlášený. Konverzace
            starší než {retentionDays} dní se mažou automaticky.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={String(days)}
            onValueChange={(value) => setDays(Number(value))}
          >
            <SelectTrigger className="w-40" aria-label="Období">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {DAY_OPTIONS.map((option) => (
                <SelectItem key={option} value={String(option)}>
                  Posledních {option} dní
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            className="text-destructive hover:text-destructive"
            onClick={() => setIsPurgeOpen(true)}
            disabled={!status.data?.tablesExist}
          >
            <Trash2 className="size-4" />
            Smazat staré konverzace
          </Button>
        </div>
      </header>

      <AiChatStatusNotices data={status.data} isError={status.isError} />
      {history.isError && (
        <p className="text-sm text-destructive">
          Historii se nepodařilo načíst.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {!totals ? (
          Array.from({ length: 4 }).map((_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: skeleton
            <StatCardSkeleton key={i} />
          ))
        ) : (
          <>
            <StatCard
              title="Dotazy"
              value={formatNumber(totals.questions)}
              footer={`za ${days} dní`}
              icon={MessageCircleQuestion}
            />
            <StatCard
              title="Přihlášení"
              value={formatNumber(totals.signedIn)}
              footer={
                totals.questions > 0
                  ? `${Math.round((totals.signedIn / totals.questions) * 100)} % dotazů`
                  : undefined
              }
              icon={UserCheck}
            />
            <StatCard
              title="Bez odpovědi"
              value={formatNumber(unanswered)}
              footer="chyba API, limit nebo přerušení"
              icon={MessageSquareX}
            />
            <StatCard
              title="Odhad nákladů"
              value={formatUsd(totals.cost)}
              footer={
                totals.costComplete
                  ? `Přibližně ${(totals.cost * APPROX_USD_TO_CZK).toLocaleString("cs-CZ", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Kč (kurz 22,4 Kč/USD)`
                  : `Přibližně ${(totals.cost * APPROX_USD_TO_CZK).toLocaleString("cs-CZ", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Kč; část modelů nemá cenu v ceníku`
              }
              icon={CircleDollarSign}
            />
          </>
        )}
      </div>

      {history.data && (
        <section className="rounded-lg border border-border bg-card p-4">
          <h2 className="mb-3 text-sm font-medium text-muted-foreground">
            Dotazy po dnech
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={history.data.daily}
                margin={{ top: 4, right: 4, left: -16, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="var(--border)"
                />
                <XAxis
                  dataKey="day"
                  tickFormatter={shortDay}
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  minTickGap={16}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                />
                <ChartTooltip
                  content={<DailyTooltip />}
                  cursor={{ fill: "var(--muted)", opacity: 0.4 }}
                />
                <Bar
                  dataKey="answers"
                  name="Zodpovězené"
                  stackId="q"
                  fill="var(--chart-2)"
                />
                <Bar
                  dataKey="unanswered"
                  name="Bez odpovědi"
                  stackId="q"
                  fill="var(--chart-5)"
                  radius={[3, 3, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {history.data && (
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="rounded-lg border border-border bg-card p-4">
            <h3 className="text-sm font-medium text-muted-foreground">
              Tokeny
            </h3>
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              <dt className="text-muted-foreground">Vstup (bez cache)</dt>
              <dd className="text-right font-mono">
                {formatNumber(history.data.totals.input)}
              </dd>
              <dt className="text-muted-foreground">Čtení z cache</dt>
              <dd className="text-right font-mono">
                {formatNumber(history.data.totals.cacheRead)}
              </dd>
              <dt className="text-muted-foreground">Zápis do cache</dt>
              <dd className="text-right font-mono">
                {formatNumber(history.data.totals.cacheWrite)}
              </dd>
              <dt className="text-muted-foreground">Výstup</dt>
              <dd className="text-right font-mono">
                {formatNumber(history.data.totals.output)}
              </dd>
            </dl>
          </div>
          <div className="rounded-lg border border-border bg-card p-4">
            <h3 className="text-sm font-medium text-muted-foreground">
              Modely
            </h3>
            {history.data.models.length > 0 ? (
              <ul className="mt-3 space-y-1 text-sm">
                {history.data.models.map((model) => (
                  <li key={model.model} className="flex justify-between gap-4">
                    <span className="truncate font-mono text-xs">
                      {model.model}
                    </span>
                    <span className="font-mono">
                      {formatNumber(model.answers)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">
                Zatím žádné odpovědi.
              </p>
            )}
          </div>
          <div className="rounded-lg border border-border bg-card p-4">
            <h3 className="text-sm font-medium text-muted-foreground">
              Dostupné nástroje
            </h3>
            {history.data.tools.length > 0 ? (
              <ul className="mt-3 space-y-3 text-sm">
                {history.data.tools.map((tool) => (
                  <li key={tool.name} className="space-y-0.5">
                    <div className="flex justify-between gap-3">
                      <span className="wrap-anywhere font-mono text-xs">{tool.name}</span>
                      <span className="shrink-0 font-mono">{formatNumber(tool.calls)}</span>
                    </div>
                    <p className="text-xs leading-relaxed text-muted-foreground">{tool.description}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">Zatím žádné.</p>
            )}
          </div>
        </div>
      )}

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-lg font-semibold">Konverzace</h2>
          {/* Pole, tlačítka i výběr období mají všechny h-8 (výchozí Button a SelectTrigger). */}
          <form onSubmit={submitSearch} className="flex items-center gap-2">
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Hledat v dotazech a odpovědích"
              className="h-8 w-64"
              aria-label="Hledat v konverzacích"
            />
            <Button type="submit" variant="outline">
              <Search className="size-4" />
              Hledat
            </Button>
          </form>
        </div>

        <div className="rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-40">Poslední zpráva</TableHead>
                <TableHead>První dotaz</TableHead>
                <TableHead className="w-24 text-right">Zpráv</TableHead>
                <TableHead className="w-32">Návštěvník</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!list || list.conversations.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={4}
                    className="py-8 text-center text-muted-foreground"
                  >
                    {conversations.isPending
                      ? "Načítání..."
                      : search
                        ? "Nic nenalezeno."
                        : "Zatím žádné konverzace."}
                  </TableCell>
                </TableRow>
              ) : (
                list.conversations.map((conversation) => (
                  <TableRow
                    key={conversation.id}
                    className="cursor-pointer"
                    onClick={() => setOpenId(conversation.id)}
                  >
                    <TableCell className="text-sm text-muted-foreground">
                      {toCzechDateFormat(conversation.updated_at)}
                    </TableCell>
                    <TableCell className="max-w-0">
                      <button
                        type="button"
                        className="block w-full truncate text-left text-sm hover:underline"
                        onClick={(event) => {
                          event.stopPropagation()
                          setOpenId(conversation.id)
                        }}
                      >
                        {conversation.first_question ?? "—"}
                      </button>
                      {conversation.page_url && (
                        <span className="block truncate font-mono text-xs text-muted-foreground">
                          {conversation.page_url}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm">
                      {conversation.messages}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {conversation.signed_in ? "Přihlášený" : "Anonym"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {list && list.total > list.pageSize && (
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Stránka {page} z {totalPages} · {formatNumber(list.total)}{" "}
              konverzací
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
              >
                <ChevronLeft className="size-4" />
                Předchozí
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
              >
                Další
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        )}
      </section>

      <ConversationDialog id={openId} onClose={() => setOpenId(null)} />

      <AlertDialog open={isPurgeOpen} onOpenChange={setIsPurgeOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Smazat staré konverzace?</AlertDialogTitle>
            <AlertDialogDescription>
              Trvale se smažou konverzace AI asistenta, ve kterých nikdo nepsal
              déle než {retentionDays} dní, včetně všech zpráv. Tuto akci nelze
              vrátit zpět.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Zrušit</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(event) => {
                event.preventDefault()
                purge.mutate()
              }}
              disabled={purge.isPending}
            >
              Smazat
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
