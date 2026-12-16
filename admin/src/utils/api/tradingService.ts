import { api } from "@/utils/api/axiosInstance.ts"
import type { TradingAdmin, TradingFeatureAccess, TradingOrders, TradingUser } from "@/utils/types/trading.ts"

export const getTradingAdmin = async (): Promise<TradingAdmin> =>
  (await api.get<TradingAdmin>("trading/admin.php")).data

export const getTradingUsers = async (): Promise<TradingUser[]> =>
  (await api.get<{ users: TradingUser[] }>("trading/admin_users.php")).data.users

export const getTradingFeatureAccess = async (): Promise<TradingFeatureAccess> =>
  (await api.get<TradingFeatureAccess>("trading/admin_feature_access.php")).data

export const updateTradingFeatureAccess = async (data: TradingFeatureAccess): Promise<TradingFeatureAccess> =>
  (await api.post<TradingFeatureAccess>("trading/admin_feature_access.php", {
    mode: data.mode,
    user_ids: data.users.filter((user) => user.enabled).map((user) => user.user_id),
  })).data

export const getTradingOrders = async (page: number, userId: number | null): Promise<TradingOrders> =>
  (
    await api.get<TradingOrders>("trading/admin_orders.php", {
      params: { page, per_page: 20, user_id: userId ?? undefined },
    })
  ).data

export const setTradingEnabled = async (data: {
  enabled: boolean
  reason: string
}): Promise<TradingAdmin> =>
  (await api.post<TradingAdmin>("trading/admin.php", data)).data

export const updateTradingUserConnection = async (data: {
  user_id: number
  status: string
  status_reason: string | null
  /** Write-only: sent once, never returned by the API. */
  api_key?: string
}): Promise<void> => {
  await api.post("trading/admin_users.php", { action: "update_connection", ...data })
}

export const updateTradingUserSettings = async (data: {
  user_id: number
  paused: boolean
  paused_reason: string | null
  max_order_eur: number
  max_daily_eur: number
  buy_with_less: boolean
}): Promise<void> => {
  await api.post("trading/admin_users.php", { action: "update_settings", ...data })
}

export const updateTradingUserStrategy = async (data: {
  user_id: number
  strategy_id: number
  name: string
  amount_eur: number
  status: string
  status_reason: string | null
  frequency?: "once" | "day" | "week" | "month"
  day_of_period?: number | null
  hour?: number | null
  coins?: { asset_label: string; allocation: number }[]
}): Promise<void> => {
  await api.post("trading/admin_users.php", { action: "update_strategy", ...data })
}

export const cancelTradingUserStrategy = async (data: {
  user_id: number
  strategy_id: number
  status_reason: string | null
}): Promise<void> => {
  await api.post("trading/admin_users.php", { action: "cancel_strategy", ...data })
}
