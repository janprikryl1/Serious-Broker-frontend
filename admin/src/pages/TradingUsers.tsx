import { useEffect, useState, type FC } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import axios from "axios"
import { Pencil, Plus, Trash2, X } from "lucide-react"
import { toast } from "sonner"
import {
  cancelTradingUserStrategy,
  updateTradingUserConnection,
  updateTradingUserSettings,
  updateTradingUserStrategy,
} from "@/utils/api/tradingService.ts"
import { toCzechDateFormat } from "@/utils/functions/dateFunctions.ts"
import {
  CONNECTIONS,
  STRATEGIES,
  formatEur,
  lookOf,
  reasonText,
  scheduleText,
  userName,
} from "@/utils/functions/tradingTexts.ts"
import { useTradingUsers } from "@/utils/hooks/useTradingUsers.ts"
import type { TradingStrategy, TradingUser } from "@/utils/types/trading.ts"
import { Notice } from "@/components/aiChat/AiChatShared.tsx"
import { StateCell } from "@/components/trading/StateCell.tsx"
import { TradingHeader } from "@/components/trading/TradingHeader.tsx"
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
import { Badge } from "@/components/ui/badge.tsx"
import { Button } from "@/components/ui/button.tsx"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx"
import { Input } from "@/components/ui/input.tsx"
import { Label } from "@/components/ui/label.tsx"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx"
import { Separator } from "@/components/ui/separator.tsx"
import { Skeleton } from "@/components/ui/skeleton.tsx"
import { Switch } from "@/components/ui/switch.tsx"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table.tsx"

const API_KEY_PATTERN = /^[A-Za-z0-9]{64}$/
const USERS_QUERY_KEY = ["admin", "trading", "users"]
const OVERVIEW_QUERY_KEY = ["admin", "trading", "overview"]

/** Statuses the API lets an admin set on a strategy. */
const STRATEGY_STATUSES: Record<string, string> = {
  active: "aktivní",
  paused: "pozastaveno",
  stopped: "zastaveno",
  finished: "dokončeno",
  error: "chyba",
}

const formatBalance = (asset: string, value: number) =>
  asset === "EUR" ? formatEur(value) : value.toLocaleString("cs-CZ", { maximumSignificantDigits: 8 })

const limitsText = ({ settings }: TradingUser) =>
  settings ? `${formatEur(settings.max_order_eur)} na obchod, ${formatEur(settings.max_daily_eur)} denně` : "výchozí"

const errorMessage = (error: unknown, fallback: string) =>
  axios.isAxiosError(error) ? error.response?.data?.message ?? error.response?.data?.error ?? fallback : fallback

const ConnectionSection: FC<{ user: TradingUser; onInvalidate: () => void }> = ({ user, onInvalidate }) => {
  const connection = user.connection
  const [isEditing, setIsEditing] = useState(false)
  const [status, setStatus] = useState(connection?.status ?? "disconnected")
  const [statusReason, setStatusReason] = useState(connection?.status_reason ?? "")
  // Write-only: the API never returns the key, it only leaves this form once.
  const [apiKey, setApiKey] = useState("")

  useEffect(() => {
    setIsEditing(false)
    setStatus(connection?.status ?? "disconnected")
    setStatusReason(connection?.status_reason ?? "")
    setApiKey("")
  }, [connection?.status, connection?.status_reason])

  const mutation = useMutation({
    mutationFn: updateTradingUserConnection,
    onSuccess: () => {
      toast.success("Propojení bylo uloženo")
      setIsEditing(false)
      setApiKey("")
      onInvalidate()
    },
    onError: (error) => toast.error(errorMessage(error, "Propojení se nepodařilo uložit.")),
  })

  const connectionLook = connection ? lookOf(CONNECTIONS, connection.status) : lookOf(CONNECTIONS, "disconnected")
  const trimmedKey = apiKey.trim()
  const isKeyInvalid = trimmedKey !== "" && !API_KEY_PATTERN.test(trimmedKey)
  const isKeyBlocked = trimmedKey !== "" && (status === "disconnecting" || status === "disconnected")

  return (
    <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-semibold">Propojení Revolut X</h3>
          {connection && !isEditing && (
            <Button type="button" variant="outline" size="sm" onClick={() => setIsEditing(true)}>
              <Pencil className="size-3.5" />
              Upravit
            </Button>
          )}
        </div>
        {!connection ? (
          <p className="text-muted-foreground">Uživatel nemá propojený Revolut X účet.</p>
        ) : isEditing ? (
          <div className="space-y-3 rounded-md border border-border p-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Stav propojení</Label>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(CONNECTIONS).map(([key, look]) => (
                      <SelectItem key={key} value={key}>
                        {look.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="conn-reason">Důvod stavu</Label>
                <Input
                  id="conn-reason"
                  value={statusReason}
                  onChange={(e) => setStatusReason(e.target.value)}
                  placeholder="např. neplatný klíč"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="conn-api-key">Nový API klíč</Label>
              <Input
                id="conn-api-key"
                type="password"
                autoComplete="new-password"
                spellCheck={false}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="ponechte prázdné pro zachování současného klíče"
              />
              <p className="text-xs text-muted-foreground">
                Klíč se jen zapíše a zašifruje, zpět ho přečíst nejde. Bez stavu „propojeno“ ho worker znovu ověří.
              </p>
              {isKeyInvalid && <p className="text-xs text-destructive">Klíč musí mít 64 písmen a číslic.</p>}
              {isKeyBlocked && (
                <p className="text-xs text-destructive">Ve stavu odpojování nebo odpojeno nový klíč uložit nejde.</p>
              )}
            </div>
            {status === "verified" && connection.status !== "verified" && (
              <p className="text-xs text-amber-500">
                Ruční nastavení „propojeno“ přeskočí ověření klíče workerem vůči burze.
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsEditing(false)}>
                Zrušit
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={mutation.isPending || isKeyInvalid || isKeyBlocked}
                onClick={() =>
                  mutation.mutate({
                    user_id: user.user_id,
                    status,
                    status_reason: statusReason.trim() || null,
                    ...(trimmedKey ? { api_key: trimmedKey } : {}),
                  })
                }
              >
                {mutation.isPending ? "Ukládám…" : "Uložit"}
              </Button>
            </div>
          </div>
        ) : (
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5">
            <dt className="text-muted-foreground">Stav</dt>
            <dd>
              <Badge variant={connectionLook.variant}>{connectionLook.label}</Badge>
              {connection.status_reason && (
                <span className="ml-2 text-xs text-muted-foreground">{reasonText(connection.status_reason)}</span>
              )}
            </dd>

            <dt className="text-muted-foreground">Klíč nastaven</dt>
            <dd>{toCzechDateFormat(connection.created_at_utc)}</dd>

            <dt className="text-muted-foreground">Ověřeno</dt>
            <dd>{connection.verified_at_utc ? toCzechDateFormat(connection.verified_at_utc) : "-"}</dd>

            {connection.consent_version && (
              <>
                <dt className="text-muted-foreground">Souhlas s podmínkami</dt>
                <dd>
                  verze {connection.consent_version}
                  {connection.consent_at_utc && ` (${toCzechDateFormat(connection.consent_at_utc)})`}
                </dd>
              </>
            )}

            <dt className="text-muted-foreground">API klíč</dt>
            <dd>
              {connection.api_key_last4 ? (
                <code className="rounded bg-muted px-2 py-0.5 font-mono text-xs">…{connection.api_key_last4}</code>
              ) : (
                "-"
              )}
            </dd>
          </dl>
        )}
    </div>
  )
}

const SettingsSection: FC<{ user: TradingUser; onInvalidate: () => void }> = ({ user, onInvalidate }) => {
  const settings = user.settings
  const [isEditing, setIsEditing] = useState(false)
  const [paused, setPaused] = useState(settings?.paused ?? false)
  const [pausedReason, setPausedReason] = useState(settings?.paused_reason ?? "")
  const [maxOrder, setMaxOrder] = useState(String(settings?.max_order_eur ?? 200))
  const [maxDaily, setMaxDaily] = useState(String(settings?.max_daily_eur ?? 500))
  const [buyWithLess, setBuyWithLess] = useState(settings?.buy_with_less ?? false)

  useEffect(() => {
    setIsEditing(false)
    setPaused(settings?.paused ?? false)
    setPausedReason(settings?.paused_reason ?? "")
    setMaxOrder(String(settings?.max_order_eur ?? 200))
    setMaxDaily(String(settings?.max_daily_eur ?? 500))
    setBuyWithLess(settings?.buy_with_less ?? false)
  }, [settings])

  const mutation = useMutation({
    mutationFn: updateTradingUserSettings,
    onSuccess: () => {
      toast.success("Nastavení a limity byly uloženy")
      setIsEditing(false)
      onInvalidate()
    },
    onError: (error) => toast.error(errorMessage(error, "Nastavení se nepodařilo uložit.")),
  })

  const orderLimit = Number(maxOrder)
  const dailyLimit = Number(maxDaily)
  const isValidLimits = orderLimit >= 1 && orderLimit <= 1_000_000 && dailyLimit >= 1 && dailyLimit <= 1_000_000
  const isOrderAboveDaily = isValidLimits && orderLimit > dailyLimit

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold">Nastavení a limity obchodování</h3>
        {!isEditing && (
          <Button type="button" variant="outline" size="sm" onClick={() => setIsEditing(true)}>
            <Pencil className="size-3.5" />
            Upravit
          </Button>
        )}
      </div>

      {isEditing ? (
        <div className="space-y-3 rounded-md border border-border p-3">
          <div className="flex items-center justify-between gap-4">
            <Label htmlFor="user-paused">Pozastavit obchodování</Label>
            <Switch id="user-paused" checked={paused} onCheckedChange={setPaused} />
          </div>
          {paused && (
            <div className="space-y-1.5">
              <Label htmlFor="user-paused-reason">Důvod pozastavení</Label>
              <Input
                id="user-paused-reason"
                value={pausedReason}
                onChange={(e) => setPausedReason(e.target.value)}
                placeholder="např. na žádost uživatele"
              />
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="user-max-order">Max. na obchod (EUR)</Label>
              <Input
                id="user-max-order"
                type="number"
                min={1}
                max={1000000}
                step="0.01"
                value={maxOrder}
                onChange={(e) => setMaxOrder(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="user-max-daily">Denní limit (EUR)</Label>
              <Input
                id="user-max-daily"
                type="number"
                min={1}
                max={1000000}
                step="0.01"
                value={maxDaily}
                onChange={(e) => setMaxDaily(e.target.value)}
              />
            </div>
          </div>
          {isOrderAboveDaily && (
            <p className="text-xs text-amber-500">
              Limit na jeden obchod je vyšší než denní limit (efektivně ho omezí denní limit).
            </p>
          )}
          <div className="flex items-center justify-between gap-4">
            <Label htmlFor="user-buy-less">Koupit za dostupné při nižším zůstatku</Label>
            <Switch id="user-buy-less" checked={buyWithLess} onCheckedChange={setBuyWithLess} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setIsEditing(false)}>
              Zrušit
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!isValidLimits || mutation.isPending}
              onClick={() =>
                mutation.mutate({
                  user_id: user.user_id,
                  paused,
                  paused_reason: paused ? pausedReason.trim() || null : null,
                  max_order_eur: Number(maxOrder),
                  max_daily_eur: Number(maxDaily),
                  buy_with_less: buyWithLess,
                })
              }
            >
              {mutation.isPending ? "Ukládám…" : "Uložit"}
            </Button>
          </div>
        </div>
      ) : (
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5">
          <dt className="text-muted-foreground">Obchodování</dt>
          <dd>
            <Badge variant={settings?.paused ? "secondary" : "default"}>
              {settings?.paused ? "pozastaveno" : "povoleno"}
            </Badge>
            {settings?.paused && settings.paused_reason && (
              <span className="ml-2 text-xs text-muted-foreground">{reasonText(settings.paused_reason)}</span>
            )}
          </dd>

          <dt className="text-muted-foreground">Max. na obchod</dt>
          <dd>{settings ? formatEur(settings.max_order_eur) : "výchozí"}</dd>

          <dt className="text-muted-foreground">Denní limit</dt>
          <dd>{settings ? formatEur(settings.max_daily_eur) : "výchozí"}</dd>

          <dt className="text-muted-foreground">Nižší zůstatek</dt>
          <dd>{settings ? (settings.buy_with_less ? "koupí za dostupné" : "přeskočí termín") : "výchozí"}</dd>
        </dl>
      )}
    </div>
  )
}

type Frequency = "once" | "day" | "week" | "month"
type CoinRow = { id: number; asset_label: string; percent: string }

let nextCoinRowId = 0

const FREQUENCIES: Record<Frequency, string> = {
  once: "jednorázově",
  day: "denně",
  week: "týdně",
  month: "měsíčně",
}

const WEEKDAY_OPTIONS = ["pondělí", "úterý", "středa", "čtvrtek", "pátek", "sobota", "neděle"]

const formatShare = (value: number) => value.toLocaleString("cs-CZ", { maximumFractionDigits: 2 })

const coinRowsOf = (strategy: TradingStrategy): CoinRow[] =>
  strategy.coins.map((coin) => ({
    id: nextCoinRowId++,
    asset_label: coin.asset_label,
    percent: String(Math.round(coin.allocation * 10000) / 100),
  }))

/** What blocks saving the schedule, or null. */
const scheduleProblem = (frequency: Frequency, hour: string, day: string): string | null => {
  if (frequency === "once") return null
  const hourNumber = Number(hour)
  if (hour === "" || !Number.isInteger(hourNumber) || hourNumber < 0 || hourNumber > 23) return "Hodina musí být 0–23."
  const dayNumber = Number(day)
  if (frequency === "week" && !(dayNumber >= 1 && dayNumber <= 7)) return "Vyberte den v týdnu."
  if (frequency === "month" && !(Number.isInteger(dayNumber) && dayNumber >= 1 && dayNumber <= 28))
    return "Den v měsíci musí být 1–28."
  return null
}

/** What blocks saving the coins, or null. */
const coinsProblem = (rows: CoinRow[]): string | null => {
  if (rows.length === 0) return "Strategie musí mít aspoň jednu minci."
  if (rows.length > 30) return "Nejvýše 30 mincí."
  const labels = rows.map((row) => row.asset_label.trim().toUpperCase())
  if (labels.some((label) => !/^[A-Z0-9]{1,20}$/.test(label))) return "Zkratka mince smí mít jen písmena a číslice."
  if (new Set(labels).size !== labels.length) return "Mince se opakuje."
  if (rows.some((row) => !(Number(row.percent) > 0))) return "Podíl mince musí být větší než 0."
  return null
}

const StrategyItem: FC<{ userId: number; strategy: TradingStrategy; onInvalidate: () => void }> = ({
  userId,
  strategy,
  onInvalidate,
}) => {
  const isPlan = strategy.source === "plan"
  const isClosed = strategy.status === "stopped" || strategy.status === "finished"
  const [isEditing, setIsEditing] = useState(false)
  const [isCancelOpen, setIsCancelOpen] = useState(false)
  const [name, setName] = useState(strategy.name)
  const [amountEur, setAmountEur] = useState(String(strategy.amount_eur))
  const [status, setStatus] = useState(strategy.status)
  const [statusReason, setStatusReason] = useState(strategy.status_reason ?? "")
  const [frequency, setFrequency] = useState<Frequency>(strategy.frequency ?? "day")
  const [hour, setHour] = useState(String(strategy.hour ?? 10))
  const [day, setDay] = useState(String(strategy.day_of_period ?? 1))
  const [coins, setCoins] = useState<CoinRow[]>(coinRowsOf(strategy))

  useEffect(() => {
    setIsEditing(false)
    setName(strategy.name)
    setAmountEur(String(strategy.amount_eur))
    setStatus(strategy.status)
    setStatusReason(strategy.status_reason ?? "")
    setFrequency(strategy.frequency ?? "day")
    setHour(String(strategy.hour ?? 10))
    setDay(String(strategy.day_of_period ?? 1))
    setCoins(coinRowsOf(strategy))
  }, [strategy])

  const mutation = useMutation({
    mutationFn: updateTradingUserStrategy,
    onSuccess: () => {
      toast.success("Strategie byla uložena")
      setIsEditing(false)
      onInvalidate()
    },
    onError: (error) => toast.error(errorMessage(error, "Strategii se nepodařilo uložit.")),
  })

  const cancelMutation = useMutation({
    mutationFn: cancelTradingUserStrategy,
    onSuccess: () => {
      toast.success("Strategie byla zrušena")
      onInvalidate()
    },
    onError: (error) => toast.error(errorMessage(error, "Strategii se nepodařilo zrušit.")),
  })

  const look = lookOf(STRATEGIES, strategy.status)
  const amount = Number(amountEur)
  const problem =
    (!name.trim() && "Vyplňte název.") ||
    (!(amount >= 1 && amount <= 1_000_000) && "Částka musí být 1–1 000 000 EUR.") ||
    scheduleProblem(frequency, hour, day) ||
    (!isPlan && coinsProblem(coins)) ||
    null
  const percentSum = coins.reduce((total, row) => total + (Number(row.percent) || 0), 0)
  const frequencyOptions = (Object.keys(FREQUENCIES) as Frequency[]).filter((key) => !isPlan || key !== "once")

  const updateCoin = (index: number, patch: Partial<CoinRow>) =>
    setCoins((rows) => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)))

  const save = () =>
    mutation.mutate({
      user_id: userId,
      strategy_id: strategy.id,
      name: name.trim(),
      amount_eur: amount,
      status,
      status_reason: statusReason.trim() || null,
      frequency,
      hour: frequency === "once" ? null : Number(hour),
      day_of_period: frequency === "week" || frequency === "month" ? Number(day) : null,
      ...(isPlan
        ? {}
        : {
            coins: coins.map((row) => ({
              asset_label: row.asset_label.trim().toUpperCase(),
              allocation: Number(row.percent),
            })),
          }),
    })

  return (
    <li className="space-y-2 rounded-md border border-border p-3">
      {isEditing ? (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor={`strat-name-${strategy.id}`}>Název</Label>
              <Input id={`strat-name-${strategy.id}`} value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`strat-amount-${strategy.id}`}>Částka (EUR)</Label>
              <Input
                id={`strat-amount-${strategy.id}`}
                type="number"
                min={1}
                max={1000000}
                step="0.01"
                value={amountEur}
                onChange={(e) => setAmountEur(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Stav</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(STRATEGY_STATUSES).map(([key, label]) => (
                    <SelectItem key={key} value={key}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`strat-reason-${strategy.id}`}>Důvod stavu</Label>
              <Input
                id={`strat-reason-${strategy.id}`}
                value={statusReason}
                onChange={(e) => setStatusReason(e.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Frekvence</Label>
              <Select value={frequency} onValueChange={(value) => setFrequency(value as Frequency)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {frequencyOptions.map((key) => (
                    <SelectItem key={key} value={key}>
                      {FREQUENCIES[key]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {frequency === "week" && (
              <div className="space-y-1.5">
                <Label>Den v týdnu</Label>
                <Select value={day} onValueChange={setDay}>
                  <SelectTrigger>
                    <SelectValue placeholder="vyberte den" />
                  </SelectTrigger>
                  <SelectContent>
                    {WEEKDAY_OPTIONS.map((label, index) => (
                      <SelectItem key={label} value={String(index + 1)}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            {frequency === "month" && (
              <div className="space-y-1.5">
                <Label htmlFor={`strat-day-${strategy.id}`}>Den v měsíci</Label>
                <Input
                  id={`strat-day-${strategy.id}`}
                  type="number"
                  min={1}
                  max={28}
                  value={day}
                  onChange={(e) => setDay(e.target.value)}
                />
              </div>
            )}
            {frequency !== "once" && (
              <div className="space-y-1.5">
                <Label htmlFor={`strat-hour-${strategy.id}`}>Hodina (Europe/Prague)</Label>
                <Input
                  id={`strat-hour-${strategy.id}`}
                  type="number"
                  min={0}
                  max={23}
                  value={hour}
                  onChange={(e) => setHour(e.target.value)}
                />
              </div>
            )}
          </div>
          {isPlan && (
            <p className="text-xs text-muted-foreground">
              Název, částka a termín se uloží do investičního plánu uživatele. Složení mincí se mění v plánu.
            </p>
          )}

          {!isPlan && (
            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <Label>Složení mincí</Label>
                <span className="text-xs text-muted-foreground">
                  součet {formatShare(percentSum)} % (při uložení se přepočítá na 100 %)
                </span>
              </div>
              <ul className="space-y-1.5">
                {coins.map((row, index) => (
                  <li key={row.id} className="flex items-center gap-2">
                    <Input
                      aria-label="Mince"
                      className="w-28 uppercase"
                      value={row.asset_label}
                      onChange={(e) => updateCoin(index, { asset_label: e.target.value })}
                      placeholder="BTC"
                    />
                    <Input
                      aria-label="Podíl v %"
                      type="number"
                      min={0}
                      step="0.01"
                      className="w-28"
                      value={row.percent}
                      onChange={(e) => updateCoin(index, { percent: e.target.value })}
                    />
                    <span className="text-xs text-muted-foreground">%</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label="Odebrat minci"
                      onClick={() => setCoins((rows) => rows.filter((_, i) => i !== index))}
                    >
                      <X className="size-3.5" />
                    </Button>
                  </li>
                ))}
              </ul>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCoins((rows) => [...rows, { id: nextCoinRowId++, asset_label: "", percent: "" }])}
              >
                <Plus className="size-3.5" />
                Přidat minci
              </Button>
            </div>
          )}

          {problem && <p className="text-xs text-destructive">{problem}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setIsEditing(false)}>
              Zrušit úpravy
            </Button>
            <Button type="button" size="sm" disabled={!!problem || mutation.isPending} onClick={save}>
              {mutation.isPending ? "Ukládám…" : "Uložit"}
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-medium">{strategy.name}</span>
              <span className="ml-2 text-xs text-muted-foreground">
                {strategy.source === "plan"
                  ? `investiční plán${strategy.investment_plan_id ? ` #${strategy.investment_plan_id}` : ""}`
                  : "jednoduchý formulář"}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={look.variant}>{look.label}</Badge>
              <Button type="button" variant="ghost" size="sm" aria-label="Upravit strategii" onClick={() => setIsEditing(true)}>
                <Pencil className="size-3.5" />
              </Button>
              {!isClosed && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label="Zrušit strategii"
                  onClick={() => setIsCancelOpen(true)}
                >
                  <Trash2 className="size-3.5 text-destructive" />
                </Button>
              )}
            </div>
          </div>

          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs">
            <dt className="text-muted-foreground">Částka a termín</dt>
            <dd>
              {formatEur(strategy.amount_eur)} · {scheduleText(strategy)}
            </dd>

            {strategy.status_reason && (
              <>
                <dt className="text-muted-foreground">Důvod stavu</dt>
                <dd>{reasonText(strategy.status_reason)}</dd>
              </>
            )}

            {strategy.activated_at_utc && (
              <>
                <dt className="text-muted-foreground">Aktivováno</dt>
                <dd>{toCzechDateFormat(strategy.activated_at_utc)}</dd>
              </>
            )}

            <dt className="text-muted-foreground">Další termín</dt>
            <dd>{strategy.next_slot_utc ? toCzechDateFormat(strategy.next_slot_utc) : "-"}</dd>

            <dt className="text-muted-foreground">Semafory</dt>
            <dd>
              {[
                strategy.buy_light_name && `nákup: ${strategy.buy_light_name}`,
                strategy.sell_light_name && `prodej: ${strategy.sell_light_name}`,
              ]
                .filter(Boolean)
                .join(" · ") || "bez semaforů"}
            </dd>

            <dt className="text-muted-foreground">Mince</dt>
            <dd>
              {strategy.coins
                .map((coin) => {
                  const price =
                    coin.initial_price_eur !== undefined && coin.initial_price_eur !== null
                      ? ` (výchozí ${formatEur(coin.initial_price_eur)})`
                      : ""
                  return `${coin.asset_label} ${formatShare(coin.allocation * 100)} %${price}`
                })
                .join(", ") || "-"}
            </dd>

            <dt className="text-muted-foreground">Statistika</dt>
            <dd>
              obchodů: {strategy.trades} · nakoupeno {formatEur(strategy.bought_eur)} · prodáno{" "}
              {formatEur(strategy.sold_eur)}
            </dd>
          </dl>
        </>
      )}

      <AlertDialog open={isCancelOpen} onOpenChange={setIsCancelOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Zrušit strategii „{strategy.name}“?</AlertDialogTitle>
            <AlertDialogDescription>
              Strategie se natrvalo zastaví a otevřené pokyny se zruší. Historie obchodů zůstane zachovaná.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Ponechat</AlertDialogCancel>
            <AlertDialogAction
              disabled={cancelMutation.isPending}
              onClick={() => cancelMutation.mutate({ user_id: userId, strategy_id: strategy.id, status_reason: "admin" })}
            >
              Zrušit strategii
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </li>
  )
}

const UserDetailDialog: FC<{ user: TradingUser | null; onClose: () => void }> = ({ user, onClose }) => {
  const queryClient = useQueryClient()
  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: USERS_QUERY_KEY })
    void queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEY })
  }

  return (
    <Dialog open={!!user} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[min(90vw,56rem)] !max-w-none max-h-[88vh] overflow-y-auto p-6 text-base">
        {user && (
          <>
            <DialogHeader>
              <DialogTitle>{userName(user.nickname, user.user_id)}</DialogTitle>
              <DialogDescription>Detail a správa automatického obchodování uživatele</DialogDescription>
            </DialogHeader>

            <div className="space-y-4 text-sm">
              <ConnectionSection key={`connection-${user.user_id}`} user={user} onInvalidate={invalidate} />

              <Separator />

              <SettingsSection key={`settings-${user.user_id}`} user={user} onInvalidate={invalidate} />

              <Separator />

              <div className="space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-semibold">Zůstatky</h3>
                  {user.balances_updated_at_utc && (
                    <span className="text-xs text-muted-foreground">
                      aktualizováno {toCzechDateFormat(user.balances_updated_at_utc)}
                    </span>
                  )}
                </div>
                {user.balances === undefined ? (
                  <p className="text-muted-foreground">Zůstatky nejsou v datech dostupné.</p>
                ) : user.balances.length === 0 ? (
                  <p className="text-muted-foreground">Na účtu nic není nebo se zůstatky ještě nenačetly.</p>
                ) : (
                  <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {user.balances.map(({ asset, available, total }) => (
                      <li
                        key={asset}
                        className="flex items-baseline justify-between gap-3 rounded-md border border-border px-3 py-2"
                      >
                        <span className="font-medium">{asset}</span>
                        <span className="text-right">
                          {formatBalance(asset, total)}
                          {available !== total && (
                            <span className="block text-xs text-muted-foreground">
                              dostupné: {formatBalance(asset, available)}
                            </span>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <Separator />

              <div className="space-y-2">
                <h3 className="font-semibold">Strategie ({user.strategies.length})</h3>
                {user.strategies.length === 0 ? (
                  <p className="text-muted-foreground">Uživatel nemá žádné strategie.</p>
                ) : (
                  <ul className="space-y-2">
                    {user.strategies.map((strategy) => (
                      <StrategyItem
                        key={strategy.id}
                        userId={user.user_id}
                        strategy={strategy}
                        onInvalidate={invalidate}
                      />
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

const UserRow: FC<{ user: TradingUser; onSelect: (userId: number) => void }> = ({ user, onSelect }) => {
  const { connection, settings, strategies } = user
  const sum = (key: "bought_eur" | "sold_eur") => strategies.reduce((total, strategy) => total + strategy[key], 0)
  const isPaused = settings?.paused ?? false

  return (
    <TableRow className="cursor-pointer" onClick={() => onSelect(user.user_id)}>
      <TableCell className="align-top font-medium">{userName(user.nickname, user.user_id)}</TableCell>
      <StateCell
        look={connection ? lookOf(CONNECTIONS, connection.status) : lookOf(CONNECTIONS, "disconnected")}
        detail={
          connection?.status_reason
            ? reasonText(connection.status_reason)
            : connection && `od ${toCzechDateFormat(connection.verified_at_utc ?? connection.created_at_utc)}`
        }
      />
      <StateCell
        look={isPaused ? { label: "pozastaveno", variant: "secondary" } : { label: "povoleno", variant: "default" }}
        detail={isPaused ? reasonText(settings?.paused_reason ?? null) : undefined}
      />
      <TableCell className="align-top whitespace-normal">{limitsText(user)}</TableCell>
      <TableCell className="text-right align-top">
        {strategies.filter((strategy) => strategy.status === "active").length} z {strategies.length}
      </TableCell>
      <TableCell className="text-right align-top">{formatEur(sum("bought_eur"))}</TableCell>
      <TableCell className="text-right align-top">{formatEur(sum("sold_eur"))}</TableCell>
    </TableRow>
  )
}

/** Who has automatic trading set up, and in what state. */
export const TradingUsers: FC = () => {
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null)
  const { data: users, isError, isPending } = useTradingUsers()
  const selectedUser = users?.find((user) => user.user_id === selectedUserId) ?? null

  return (
    <div className="space-y-6">
      <TradingHeader title="Uživatelé" description="Kdo si nastavil automatické obchodování a v jakém je stavu" />
      {isPending && <Skeleton className="h-24 w-full" />}
      {isError && <Notice tone="error">Uživatele se nepodařilo načíst.</Notice>}
      {users && (
        <section className="rounded-lg border border-border bg-card p-5">
          {users.length === 0 ? (
            <p className="text-sm text-muted-foreground">Zatím si nikdo obchodování nenastavil.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Uživatel</TableHead>
                  <TableHead>Revolut X</TableHead>
                  <TableHead>Obchodování</TableHead>
                  <TableHead>Limity</TableHead>
                  <TableHead className="text-right">Aktivní strategie</TableHead>
                  <TableHead className="text-right">Nakoupeno</TableHead>
                  <TableHead className="text-right">Prodáno</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user) => (
                  <UserRow key={user.user_id} user={user} onSelect={setSelectedUserId} />
                ))}
              </TableBody>
            </Table>
          )}
        </section>
      )}
      <UserDetailDialog user={selectedUser} onClose={() => setSelectedUserId(null)} />
    </div>
  )
}
