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
