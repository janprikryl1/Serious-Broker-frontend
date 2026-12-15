import { useState, type FC } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import axios from "axios"
import { toast } from "sonner"
import { Activity, ArrowLeftRight, KeyRound, Layers, Power, RefreshCw } from "lucide-react"
import { getTradingAdmin, setTradingEnabled } from "@/utils/api/tradingService.ts"
import type { TradingAdmin } from "@/utils/types/trading.ts"
import { toCzechDate, toCzechDateFormat } from "@/utils/functions/dateFunctions.ts"
import { Notice } from "@/components/aiChat/AiChatShared.tsx"
import { StatCard, StatCardSkeleton } from "@/components/StatCard.tsx"
import { Button } from "@/components/ui/button.tsx"
import { Input } from "@/components/ui/input.tsx"
import { Label } from "@/components/ui/label.tsx"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog.tsx"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table.tsx"
import { cn } from "@/lib/utils.ts"
import { CONNECTIONS, formatEur, lookOf, STRATEGIES, type TradingLook } from "@/utils/functions/tradingTexts.ts"
import { TradingUsers } from "@/components/trading/TradingUsers.tsx"
import { TradingOrders } from "@/components/trading/TradingOrders.tsx"

const TRADING_KEY = ["admin", "trading"]

const EVENTS: Record<string, string> = {
  order_failed: "Pokyn neprošel",
  order_lost: "Pokyn nejde dohledat, zkontrolovat v Revolut X",
  connection_error: "Propojení nefunguje",
  strategy_paused: "Strategie pozastavena",
  reconcile_mismatch: "Záznamy nesedí s burzou",
  worker_error: "Chyba workeru",
}

const countsText = (counts: Record<string, number>, looks: Record<string, TradingLook>) =>
  Object.entries(counts)
    .map(([status, count]) => `${lookOf(looks, status).label}: ${count}`)
    .join(", ") || "žádné"

const workerValue = (control: TradingAdmin["control"]) => {
  if (!control.worker_alive) return "Neběží"
  return control.worker_mode === "live" ? "Naostro" : "Nanečisto"
}

const ConfigurationNotices: FC<{ data: TradingAdmin }> = ({ data: { configuration, control, tradable_pairs } }) => (
  <>
    {!control.worker_alive &&
      (control.worker_heartbeat_at_utc ? (
        <Notice tone="error">
          Worker se neozývá déle než 2 minuty. Nové obchody se neprovádějí a otevřené pokyny nemá kdo zrušit.
        </Notice>
      ) : (
        <Notice>
          Worker ještě neběžel naostro. Zkouška nanečisto (TRADING_MODE=dry_run) se tady neukazuje a neověřuje API
          klíče, obojí dělá až TRADING_MODE=live. Dokud je hlavní vypínač vypnutý, neobchoduje ani tehdy.
        </Notice>
      ))}
    {tradable_pairs === 0 && (
      <Notice tone="error">
        Seznam mincí je prázdný, nikdo teď nemůže zapnout strategii. Naplní ho worker naostro nebo příkaz
        scripts/sync_pairs.py --yes.
      </Notice>
    )}
    {!configuration.sodium_available && (
      <Notice tone="error">Na hostingu chybí rozšíření PHP sodium. Nikdo nemůže vložit API klíč.</Notice>
    )}
    {(!configuration.signing_key_set || !configuration.seal_key_set) && (
      <Notice tone="error">V .env na hostingu chybí veřejné klíče (TRADING_SIGNING_PUBLIC_KEY, TRADING_SIGNING_KEY_ID, TRADING_SEAL_PUBLIC_KEY).</Notice>
    )}
    {!configuration.web_enabled && (
      <Notice>Funkce je na webu skrytá (TRADING_ENABLED v .env). Běžící strategie to nezastaví, k tomu slouží vypínač níže.</Notice>
    )}
    {configuration.pilot_only && (
      <Notice>Funkci vidí jen uživatelé z TRADING_PILOT_USER_IDS.</Notice>
    )}
  </>
)

/** Switching off needs a reason, switching on a confirmation: real orders follow. */
const MasterSwitch: FC<{ data: TradingAdmin }> = ({ data }) => {
  const queryClient = useQueryClient()
  const [reason, setReason] = useState("")
  const { enabled, disabled_reason } = data.control

  const mutation = useMutation({
    mutationFn: setTradingEnabled,
    onSuccess: (result) => {
      queryClient.setQueryData(TRADING_KEY, result)
      setReason("")
      toast.success(result.control.enabled ? "Obchodování je zapnuté" : "Obchodování je vypnuté")
    },
    onError: () => toast.error("Změna se neuložila, stav se nezměnil"),
  })

  return (
    <section className="space-y-4 rounded-lg border border-border bg-card p-5">
      <div>
        <h2 className="text-lg font-semibold">Hlavní vypínač: {enabled ? "zapnuto" : "vypnuto"}</h2>
        <p className="text-sm text-muted-foreground">
          Platí pro všechny uživatele. Po vypnutí worker do 30 sekund zruší otevřené pokyny a nezakládá nové.
        </p>
        {!enabled && disabled_reason && disabled_reason !== "not_launched" && (
          <p className="mt-2 text-sm">Důvod, který vidí uživatelé: {disabled_reason}</p>
        )}
      </div>

      {enabled ? (
        <form
          className="flex flex-col gap-3 sm:flex-row sm:items-end"
          onSubmit={(event) => {
            event.preventDefault()
            mutation.mutate({ enabled: false, reason: reason.trim() })
          }}
        >
          <div className="grow space-y-2">
            <Label htmlFor="trading-reason">Důvod vypnutí (uvidí ho uživatelé)</Label>
            <Input
              id="trading-reason"
              maxLength={255}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </div>
          <Button type="submit" variant="destructive" disabled={!reason.trim() || mutation.isPending}>
            <Power className="size-4" />
            Vypnout obchodování
          </Button>
        </form>
      ) : (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button disabled={mutation.isPending}>
              <Power className="size-4" />
              Zapnout obchodování
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Zapnout obchodování všem?</AlertDialogTitle>
              <AlertDialogDescription>
                {data.control.worker_mode === "live"
                  ? "Worker běží naostro. V nejbližších termínech začne posílat skutečné pokyny na účty uživatelů."
                  : "Worker teď neběží naostro, skutečné pokyny začnou odcházet, až ho tak spustíte."}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Zrušit</AlertDialogCancel>
              <AlertDialogAction onClick={() => mutation.mutate({ enabled: true, reason: "" })}>
                Zapnout
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </section>
  )
}

const DailyVolume: FC<{ days: TradingAdmin["days"] }> = ({ days }) => (
  <section className="space-y-3 rounded-lg border border-border bg-card p-5">
    <h2 className="text-lg font-semibold">Objem za posledních 14 dní</h2>
    {days.length === 0 ? (
      <p className="text-sm text-muted-foreground">Zatím žádné obchody.</p>
    ) : (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Den (UTC)</TableHead>
            <TableHead className="text-right">Nákupy</TableHead>
            <TableHead className="text-right">Prodeje</TableHead>
            <TableHead className="text-right">Obchodů</TableHead>
            <TableHead className="text-right">Nepovedlo se</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {days.map((day) => (
            <TableRow key={day.day}>
              <TableCell>{toCzechDate(day.day)}</TableCell>
              <TableCell className="text-right">{formatEur(day.bought_eur)}</TableCell>
              <TableCell className="text-right">{formatEur(day.sold_eur)}</TableCell>
              <TableCell className="text-right">{day.trades}</TableCell>
              <TableCell className={cn("text-right", day.failed > 0 && "text-destructive")}>{day.failed}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    )}
  </section>
)

const LastErrors: FC<{ errors: TradingAdmin["errors"] }> = ({ errors }) => (
  <section className="space-y-3 rounded-lg border border-border bg-card p-5">
    <h2 className="text-lg font-semibold">Poslední chyby</h2>
    {errors.length === 0 ? (
      <p className="text-sm text-muted-foreground">Žádné chyby.</p>
    ) : (
      <ul className="divide-y divide-border text-sm">
        {errors.map((error, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: the API returns no id and the list has no state
          <li key={i} className="space-y-1 py-3">
            <div className="flex flex-wrap justify-between gap-x-4">
              <span className="font-medium">{EVENTS[error.event] ?? error.event}</span>
              <span className="text-muted-foreground">
                {error.user_id !== null && `uživatel ${error.user_id}, `}
                {toCzechDateFormat(error.created_at_utc)}
              </span>
            </div>
            {error.detail && (
              <p className="font-mono text-xs wrap-anywhere text-muted-foreground">
                {Object.entries(error.detail)
                  .map(([key, value]) => `${key}: ${typeof value === "object" ? JSON.stringify(value) : String(value)}`)
                  .join(" · ")}
              </p>
            )}
          </li>
        ))}
      </ul>
    )}
  </section>
)

export const Trading: FC = () => {
  const queryClient = useQueryClient()
  const { data, error, isPending, isFetching } = useQuery({
    queryKey: TRADING_KEY,
    queryFn: getTradingAdmin,
    refetchInterval: 30_000,
    retry: false,
  })
  const isMissing = axios.isAxiosError(error) && error.response?.status === 503

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Automatické obchodování</h1>
          <p className="text-sm text-muted-foreground">Revolut X, zkušební verze se skutečnými pokyny</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void queryClient.invalidateQueries({ queryKey: TRADING_KEY })} disabled={isFetching}>
          <RefreshCw className={cn("size-4", isFetching && "animate-spin")} />
          Obnovit
        </Button>
      </header>

      {error && (
        <Notice tone="error">
          {isMissing
            ? "Chybí databázové tabulky. Spusťte migrace backendu (docs/MIGRATIONS.md)."
            : "Stav obchodování se nepodařilo načíst."}
        </Notice>
      )}
      {data && <ConfigurationNotices data={data} />}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {isPending &&
          ["worker", "connections", "strategies", "orders"].map((key) => <StatCardSkeleton key={key} />)}
        {data && (
          <>
            <StatCard
              title="Worker"
              value={workerValue(data.control)}
              footer={
                data.control.worker_heartbeat_at_utc
                  ? `Naposledy ${toCzechDateFormat(data.control.worker_heartbeat_at_utc)}, verze ${data.control.worker_version ?? "?"}`
                  : "Ještě se neozval"
              }
              icon={Activity}
            />
            <StatCard
              title="Propojené účty"
              value={data.connections.verified ?? 0}
              footer={countsText(data.connections, CONNECTIONS)}
              icon={KeyRound}
            />
            <StatCard
              title="Aktivní strategie"
              value={data.strategies.active ?? 0}
              footer={countsText(data.strategies, STRATEGIES)}
              icon={Layers}
            />
            <StatCard title="Rozpracované pokyny" value={data.open_orders} icon={ArrowLeftRight} />
          </>
        )}
      </div>

      {data && (
        <>
          <MasterSwitch data={data} />
          <TradingUsers />
          <TradingOrders />
          <DailyVolume days={data.days} />
          <LastErrors errors={data.errors} />
        </>
      )}
    </div>
  )
}
