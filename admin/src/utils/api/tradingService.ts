import { api } from "@/utils/api/axiosInstance.ts"
import type { TradingAdmin } from "@/utils/types/trading.ts"

export const getTradingAdmin = async (): Promise<TradingAdmin> =>
  (await api.get<TradingAdmin>("trading/admin.php")).data

export const setTradingEnabled = async (data: {
  enabled: boolean
  reason: string
}): Promise<TradingAdmin> =>
  (await api.post<TradingAdmin>("trading/admin.php", data)).data
