import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  getTradingConnection,
  getTradingHistory,
  getTradingPairs,
  getTradingPublicKey,
  getTradingSettings,
  getTradingStatus,
  getTradingStrategies,
} from "../../api/tradingService.ts";
import { useUserContext } from "../../providers/providerUser.tsx";

/** Root of all trading queries: invalidating it refreshes everything on the page. */
export const TRADING_QUERY_KEY = ["trading"] as const;

const LIVE = { staleTime: 10_000, refetchOnWindowFocus: true } as const;
const REFRESH_INTERVAL = 30_000;
const PENDING_REFRESH_INTERVAL = 4_000;

/** `data === null` means that automatic trading is not available to this user. */
export const useTradingStatus = (refresh = false) => {
  const { user } = useUserContext();
  return useQuery({
    queryKey: [...TRADING_QUERY_KEY, "status"],
    queryFn: getTradingStatus,
    enabled: !!user,
    retry: false,
    staleTime: 60_000,
    refetchInterval: refresh ? REFRESH_INTERVAL : false,
  });
};

export const useTradingPublicKey = (enabled: boolean) => useQuery({
  queryKey: [...TRADING_QUERY_KEY, "public-key"],
  queryFn: getTradingPublicKey,
  enabled,
});

export const useTradingConnection = (enabled: boolean) => useQuery({
  ...LIVE,
  queryKey: [...TRADING_QUERY_KEY, "connection"],
  queryFn: getTradingConnection,
  enabled,
  refetchInterval: (query) => {
    const status = query.state.data?.connection?.status;
    return status === "pending" || status === "disconnecting" ? PENDING_REFRESH_INTERVAL : REFRESH_INTERVAL;
  },
});

export const useTradingSettings = (enabled: boolean) => useQuery({
  ...LIVE,
  queryKey: [...TRADING_QUERY_KEY, "settings"],
  queryFn: getTradingSettings,
  enabled,
});

/** Whether new trades are made for this user right now. */
export const useIsTradingRunning = () => {
  const { data: status } = useTradingStatus();
  const { data: connection } = useTradingConnection(!!status);
  const { data: settings } = useTradingSettings(!!status);
  return !!status?.enabled
    && status.worker_alive
    && settings?.paused === false
    && connection?.connection?.status === "verified"
    && connection.connection.consent_version === status.consent_version;
};

export const useTradingPairs = (enabled: boolean) => useQuery({
  queryKey: [...TRADING_QUERY_KEY, "pairs"],
  queryFn: getTradingPairs,
  enabled,
});

export const useTradingStrategies = (enabled: boolean) => useQuery({
  ...LIVE,
  queryKey: [...TRADING_QUERY_KEY, "strategies"],
  queryFn: getTradingStrategies,
  enabled,
  refetchInterval: REFRESH_INTERVAL,
});

export const useTradingHistory = (page: number, perPage: number, strategyId: number | null, asset: string | null = null) => useQuery({
  ...LIVE,
  queryKey: [...TRADING_QUERY_KEY, "history", page, perPage, strategyId, asset],
  queryFn: () => getTradingHistory(page, perPage, strategyId, asset),
  placeholderData: keepPreviousData,
  refetchInterval: REFRESH_INTERVAL,
});
