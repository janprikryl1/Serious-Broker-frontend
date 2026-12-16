export type TradingAdmin = {
  control: {
    enabled: boolean
    disabled_reason: string | null
    consent_version: string
    worker_alive: boolean
    worker_mode: "dry_run" | "live" | null
    worker_version: string | null
    worker_heartbeat_at_utc: string | null
  }
  configuration: {
    web_enabled: boolean
    pilot_only: boolean
    sodium_available: boolean
    signing_key_set: boolean
    seal_key_set: boolean
  }
  connections: Record<string, number>
  strategies: Record<string, number>
  open_orders: number
  tradable_pairs: number
  days: {
    day: string
    bought_eur: number
    sold_eur: number
    trades: number
    failed: number
  }[]
  errors: {
    created_at_utc: string
    user_id: number | null
    event: string
    detail: Record<string, unknown> | null
  }[]
}

export type TradingStrategy = {
  id: number
  name: string
  source: "plan" | "simple"
  investment_plan_id?: number | null
  amount_eur: number
  frequency: "once" | "day" | "week" | "month" | null
  day_of_period: number | null
  hour: number | null
  status: string
  status_reason: string | null
  next_slot_utc: string | null
  activated_at_utc?: string | null
  coins: { asset_label: string; allocation: number; initial_price_eur?: number | null }[]
  bought_eur: number
  sold_eur: number
  trades: number
  buy_light_name: string | null
  sell_light_name: string | null
}

export type TradingBalance = {
  asset: string
  available: number
  total: number
}

export type TradingUser = {
  user_id: number
  nickname: string | null
  connection: {
    status: string
    status_reason: string | null
    created_at_utc: string
    verified_at_utc: string | null
    api_key_last4?: string | null
    consent_version?: string | null
    consent_at_utc?: string | null
  } | null
  settings: {
    paused: boolean
    paused_reason: string | null
    buy_with_less: boolean
    max_order_eur: number
    max_daily_eur: number
  } | null
  balances?: TradingBalance[]
  balances_updated_at_utc?: string | null
  strategies: TradingStrategy[]
}

export type TradingFeatureAccess = {
  mode: "off" | "selected" | "all"
  users: {
    user_id: number
    firstname: string | null
    surname: string | null
    nickname: string | null
    email: string | null
    enabled: boolean
  }[]
}

export type TradingLightRule = {
  action: "normally" | "more" | "less" | "dont"
  action_pct: number | string
  reference?: string
}

export type TradingOrderItem = {
  kind: "order" | "run"
  item_id: number
  slot_utc: string
  user_id: number
  nickname: string | null
  strategy_name: string
  asset_label: string | null
  side: "buy" | "sell" | null
  state: string
  reason: string | null
  requested_eur: number | null
  filled_quote_eur: number | null
  filled_base: number | null
  avg_price: number | null
  fee: number | null
  fee_currency: string | null
  light_rule: TradingLightRule | null
  price_change_pct: number | null
}

export type TradingOrders = {
  items: TradingOrderItem[]
  total: number
  page: number
  per_page: number
}
