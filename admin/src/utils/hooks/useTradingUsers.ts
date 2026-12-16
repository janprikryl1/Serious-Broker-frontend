import { useQuery } from "@tanstack/react-query"
import { getTradingUsers } from "@/utils/api/tradingService.ts"

export const useTradingUsers = () =>
  useQuery({
    queryKey: ["admin", "trading", "users"],
    queryFn: getTradingUsers,
    refetchInterval: 30_000,
    retry: false,
  })
