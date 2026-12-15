import { api } from "@/utils/api/axiosInstance.ts"
import type { TradingAdmin, TradingOrders, TradingUser } from "@/utils/types/trading.ts"

export const getTradingAdmin = async (): Promise<TradingAdmin> =>
  (await api.get<TradingAdmin>("trading/admin.php")).data

export const getTradingUsers = async (): Promise<TradingUser[]> =>
  (await api.get<{ users: TradingUser[] }>("trading/admin_users.php")).data.users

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
