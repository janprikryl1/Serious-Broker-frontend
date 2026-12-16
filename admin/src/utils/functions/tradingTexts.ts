import type { TradingLightRule, TradingOrderItem, TradingStrategy } from "@/utils/types/trading.ts"

export type TradingLook = { label: string; variant: "default" | "secondary" | "destructive" | "outline" }

export const CONNECTIONS: Record<string, TradingLook> = {
  verified: { label: "propojeno", variant: "default" },
  pending: { label: "ověřuje se", variant: "secondary" },
  error: { label: "chyba", variant: "destructive" },
  disconnecting: { label: "odpojuje se", variant: "secondary" },
  disconnected: { label: "odpojeno", variant: "outline" },
}

export const STRATEGIES: Record<string, TradingLook> = {
  active: { label: "aktivní", variant: "default" },
  paused: { label: "pozastaveno", variant: "secondary" },
  needs_confirmation: { label: "čeká na potvrzení", variant: "destructive" },
  finished: { label: "dokončeno", variant: "outline" },
  stopped: { label: "zastaveno", variant: "outline" },
}

const IN_PROGRESS: TradingLook = { label: "probíhá", variant: "secondary" }

const ORDER_STATES: Record<string, TradingLook> = {
  planned: IN_PROGRESS,
  maker_sending: IN_PROGRESS,
  maker_open: IN_PROGRESS,
  canceling: IN_PROGRESS,
  taker_sending: IN_PROGRESS,
  filled: { label: "provedeno", variant: "default" },
  partial: { label: "částečně", variant: "default" },
  canceled: { label: "zrušeno", variant: "outline" },
  skipped: { label: "přeskočeno", variant: "outline" },
  missed: { label: "zmeškáno", variant: "outline" },
  failed: { label: "nepovedlo se", variant: "destructive" },
}

const REASONS: Record<string, string> = {
  light: "semafor obchod nedovolil",
  light_invalid: "semafor nejde vyhodnotit",
  reference_missing: "chybí historické maximum pro semafor",
  no_eur_pair: "mince nemá na Revolut X pár s EUR",
  no_price: "burza neměla použitelnou cenu",
  below_minimum: "částka je pod minimem burzy",
  nothing_to_sell: "strategie nemá co prodat",
  sold_in_slot: "mince se ve stejném termínu prodávala",
  sold_all_bought: "prodalo se vše, co strategie koupila",
  insufficient_eur: "na účtu nebylo dost EUR",
  less_eur_available: "sníženo, na účtu bylo méně EUR",
  order_limit: "omezeno limitem na obchod",
  daily_limit: "omezeno denním limitem",
  price_moved: "cena se moc pohnula",
  rejected: "burza pokyn odmítla",
  send_failed: "pokyn se nepodařilo odeslat",
  too_late: "termín se zmeškal",
  auth_failed: "API klíč nefunguje",
  key_unreadable: "API klíč nejde přečíst",
  key_used_elsewhere: "klíč už používá jiný účet",
  signing_key_changed: "změnil se náš veřejný klíč",
  not_connected: "účet nebyl propojený",
  check_on_exchange: "výsledek není jistý, zkontrolovat v Revolut X",
  canceled_on_exchange: "uživatel pokyn zrušil v Revolut X",
  stopped_by_user: "uživatel obchodování zastavil",
  service_disabled: "hlavní vypínač byl vypnutý",
  disconnected: "účet byl odpojen",
  exchange_unavailable: "burza nebyla dostupná",
  not_in_pilot: "uživatel není v TRADING_ALLOWED_USER_IDS workeru",
  paused: "obchodování bylo pozastavené",
  consent_outdated: "uživatel nepotvrdil nové podmínky",
  strategy_changed: "strategie čeká na potvrzení změny",
  user: "zastavil uživatel",
  admin: "zastavil administrátor",
  plan_deleted: "investiční plán byl smazán",
  account_deleted: "účet byl smazán",
  currency_not_eur: "plán není v EUR",
  composition_changed: "změnilo se složení",
  repeated_failures: "tři termíny po sobě se nepovedly",
}

export const lookOf = (looks: Record<string, TradingLook>, status: string): TradingLook =>
  looks[status] ?? { label: status, variant: "outline" }

export const orderLook = (state: string) => lookOf(ORDER_STATES, state)

export const reasonText = (reason: string | null) => (reason ? (REASONS[reason] ?? reason) : "")

export const formatEur = (value: number) =>
  value.toLocaleString("cs-CZ", { style: "currency", currency: "EUR" })

const formatPercent = (value: number) => `${value.toLocaleString("cs-CZ", { maximumFractionDigits: 2 })} %`

export const userName = (nickname: string | null, id: number) => `${nickname ?? "smazaný účet"} (${id})`

const WEEKDAYS = ["v pondělí", "v úterý", "ve středu", "ve čtvrtek", "v pátek", "v sobotu", "v neděli"]

export const scheduleText = ({ frequency, day_of_period: day, hour }: TradingStrategy) => {
  const time = `${hour ?? 0}:00`
  if (frequency === "once") return "jednorázově"
  if (frequency === "day") return `denně v ${time}`
  if (frequency === "week") return `týdně ${WEEKDAYS[(day ?? 1) - 1]} v ${time}`
  if (frequency === "month") return `měsíčně ${day}. den v ${time}`
  return "-"
}

export const coinsText = (coins: TradingStrategy["coins"]) =>
  coins.map((coin) => `${coin.asset_label} ${formatPercent(coin.allocation * 100)}`).join(", ")

const ACTIONS: Record<TradingLightRule["action"], string> = {
  normally: "beze změny částky",
  more: "částka vyšší o",
  less: "částka nižší o",
  dont: "neobchodovat",
}

/** What the traffic light did with the order. */
export const lightText = ({ light_rule: rule, price_change_pct: change }: TradingOrderItem) => {
  if (!rule) return ""
  const action = ["more", "less"].includes(rule.action)
    ? `${ACTIONS[rule.action]} ${formatPercent(Number(rule.action_pct))}`
    : ACTIONS[rule.action]
  const reference = rule.reference === "initial" ? "počáteční ceně" : "maximu"
  return `semafor: ${formatPercent(change ?? 0)} proti ${reference}, ${action}`
}
