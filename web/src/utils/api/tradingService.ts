import axios from "axios";
import { api } from "./axiosInstance.ts";
import type {
  TradingConnectionResponse,
  TradingConsents,
  TradingErrorResponse,
  TradingFormStrategy,
  TradingHistory,
  TradingOrderMode,
  TradingPair,
  TradingPreview,
  TradingSettings,
  TradingSide,
  TradingStatus,
  TradingStrategy,
} from "../types/trading.ts";

/** Error code of the trading API, `null` when the server did not answer. */
export const getTradingError = (error: unknown): TradingErrorResponse | null => {
  if (!axios.isAxiosError(error)) return null;
  const data: unknown = error.response?.data;
  return data && typeof data === "object" && "error" in data ? (data as TradingErrorResponse) : null;
};

export const getTradingStatus = async (): Promise<TradingStatus> => {
  try {
    return (await api.get<NonNullable<TradingStatus>>("trading/status.php")).data;
  } catch (error) {
    if (getTradingError(error)?.error === "not_available") return null;
    // Until the backend is deployed the endpoint does not exist at all.
    if (axios.isAxiosError(error) && error.response?.status === 404) return null;
    throw error;
  }
};

export const getTradingPublicKey = async () =>
  (await api.get<{ public_key: string; signing_key_id: string }>("trading/public_key.php")).data;

export const getTradingConnection = async () =>
  (await api.get<TradingConnectionResponse>("trading/connection.php")).data;

export const saveTradingConnection = async (data: {
  api_key?: string;
  consent_version: string;
  consents: TradingConsents;
}) => (await api.post<TradingConnectionResponse>("trading/connection.php", data)).data;

export const deleteTradingConnection = async () =>
  (await api.delete<{ status: string; check_orders_manually: boolean }>("trading/connection.php")).data;

export const getTradingSettings = async () =>
  (await api.get<TradingSettings>("trading/settings.php")).data;

export const saveTradingSettings = async (data: Partial<Omit<TradingSettings, "paused_reason">>) =>
  (await api.post<TradingSettings>("trading/settings.php", data)).data;

export const stopAllTrading = async () =>
  (await api.post<{ status: string; open_orders: number; worker_alive: boolean }>("trading/stop_all.php")).data;

export const getTradingPairs = async () =>
  (await api.get<TradingPair[]>("trading/pairs.php")).data;

export const previewPlan = async (planId: number) =>
  (await api.get<TradingPreview>("trading/preview.php", { params: { plan_id: planId } })).data;

export const previewForm = async (strategy: TradingFormStrategy) =>
  (await api.get<TradingPreview>("trading/preview.php", {
    params: strategy.side === "sell" && strategy.frequency === "once" ? {
      side: "sell",
      coins: strategy.coins.map((coin) => `${coin.asset_label}:${coin.sell_base}`).join(","),
    } : {
      side: strategy.side ?? "buy",
      coins: strategy.coins.map((coin) => `${coin.asset_label}:${coin.allocation}`).join(","),
      amount_eur: strategy.amount_eur,
      frequency: strategy.frequency,
      day_of_period: strategy.day_of_period,
      hour: strategy.hour,
      buy_traffic_light_id: strategy.buy_traffic_light_id,
      sell_traffic_light_id: strategy.sell_traffic_light_id,
    },
  })).data;

/** The saved strategy as it would trade in the other direction. */
export const previewSide = async (strategyId: number, side: TradingSide) =>
  (await api.get<TradingPreview>("trading/preview.php", { params: { strategy_id: strategyId, side } })).data;

export const getTradingStrategies = async () =>
  (await api.get<TradingStrategy[]>("trading/strategies.php")).data;

export const createStrategyFromPlan = async (planId: number, compositionHash: string, orderMode: TradingOrderMode) =>
  (await api.post("trading/strategies.php", {
    action: "create",
    investment_plan_id: planId,
    composition_hash: compositionHash,
    order_mode: orderMode,
  })).data;

export const createStrategyFromForm = async (strategy: TradingFormStrategy, compositionHash: string, orderMode: TradingOrderMode) =>
  (await api.post("trading/strategies.php", {
    ...strategy,
    action: "create",
    composition_hash: compositionHash,
    order_mode: orderMode,
  })).data;

export const confirmStrategy = async (id: number, compositionHash: string, orderMode: TradingOrderMode) =>
  (await api.post("trading/strategies.php", { action: "confirm", id, composition_hash: compositionHash, order_mode: orderMode })).data;

export const pauseStrategy = async (id: number) =>
  (await api.post("trading/strategies.php", { action: "pause", id })).data;

export const resumeStrategy = async (id: number, orderMode: TradingOrderMode) =>
  (await api.post("trading/strategies.php", { action: "resume", id, order_mode: orderMode })).data;

export const setOrderMode = async (id: number, orderMode: TradingOrderMode) =>
  (await api.post("trading/strategies.php", { action: "order_mode", id, order_mode: orderMode })).data;

export const setStrategySide = async (id: number, side: TradingSide, compositionHash: string, orderMode: TradingOrderMode) =>
  (await api.post("trading/strategies.php", { action: "side", id, side, composition_hash: compositionHash, order_mode: orderMode })).data;

export const stopStrategy = async (id: number) =>
  (await api.delete("trading/strategies.php", { params: { id } })).data;

export const getTradingHistory = async (page: number, perPage: number, strategyId: number | null, asset: string | null = null) =>
  (await api.get<TradingHistory>("trading/orders.php", {
    params: { page, per_page: perPage, strategy_id: strategyId, asset },
  })).data;
