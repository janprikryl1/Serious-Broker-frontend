export type TradingControlStatus = {
  enabled: boolean;
  disabled_reason: string | null;
  worker_alive: boolean;
  consent_version: string;
};

/** `null`: the service does not exist for this user. */
export type TradingStatus = TradingControlStatus | null;

export type TradingConnectionStatus = "pending" | "verified" | "error" | "disconnecting" | "disconnected";

export type TradingConnection = {
  status: TradingConnectionStatus;
  status_reason: string | null;
  api_key_last4: string | null;
  verified_at_utc: string | null;
  consent_version: string | null;
  consent_at_utc: string | null;
};

export type TradingBalance = {
  asset: string;
  available: number;
  total: number;
};

export type TradingConnectionResponse = {
  connection: TradingConnection | null;
  balances: TradingBalance[];
  balances_updated_at_utc: string | null;
};

export type TradingConsents = {
  terms: boolean;
  risk: boolean;
  no_withdrawal: boolean;
};

export type TradingSettings = {
  paused: boolean;
  paused_reason: string | null;
  buy_with_less: boolean;
  max_order_eur: number;
  max_daily_eur: number;
};

export type TradingPair = {
  asset_label: string;
  symbol: string;
  min_amount_eur: number;
  has_ath: boolean;
};

export type TradingFrequency = "once" | "day" | "week" | "month";

export type TradingSide = "buy" | "sell";

export type TradingPreviewCoin = {
  asset_label: string;
  /** Missing in the preview of a one-time sell. */
  allocation?: number;
  amount_eur?: number;
  /** One-time sell: the quantity to sell and what was free on the account. */
  sell_base?: string;
  available_base?: string;
  min_amount_eur?: number | null;
  tradable: boolean;
  reason: string | null;
};

export type TradingPreview = {
  side?: TradingSide;
  coins: TradingPreviewCoin[];
  used_amount_eur: number;
  used_share: number;
  amount_eur: number;
  currency: string;
  frequency: TradingFrequency | null;
  next_slot_utc: string | null;
  composition_hash: string;
  max_order_eur: number;
  max_daily_eur: number;
  problems: string[];
  warnings: string[];
};

export type TradingFormStrategy = {
  name: string;
  /** sell: sells coins on the account. Once: `sell_base` of each; on a schedule: coins worth `amount_eur`. */
  side?: TradingSide;
  coins: { asset_label: string; allocation: number; sell_base?: string }[];
  amount_eur: number;
  frequency: TradingFrequency;
  day_of_period: number | null;
  hour: number | null;
  buy_traffic_light_id: number | null;
  sell_traffic_light_id: number | null;
};

/** maker_taker: the rest is bought for a fee; maker_only: never a fee, the rest may stay unbought. */
export type TradingOrderMode = "maker_taker" | "maker_only";

export type TradingStrategyStatus = "active" | "paused" | "needs_confirmation" | "finished" | "stopped";

export type TradingStrategy = {
  id: number;
  name: string;
  source: "plan" | "simple";
  investment_plan_id: number | null;
  amount_eur: number;
  frequency: TradingFrequency | null;
  day_of_period: number | null;
  hour: number | null;
  buy_traffic_light_id: number | null;
  sell_traffic_light_id: number | null;
  order_mode: TradingOrderMode;
  side?: TradingSide;
  /** Whether the user may switch the strategy between buying and selling. */
  can_switch_side?: boolean;
  status: TradingStrategyStatus;
  status_reason: string | null;
  next_slot_utc: string | null;
  activated_at_utc: string | null;
  coins: { asset_label: string; allocation: number; initial_price_eur: number | null; sell_base?: string | null }[];
  bought_eur: number;
  sold_eur: number;
  trades: number;
};

export type TradingLightRule = {
  event: string;
  event_pct: string;
  action: "normally" | "more" | "less" | "dont";
  action_pct: string;
  reference?: string;
};

export type TradingHistoryItem = {
  kind: "order" | "run";
  item_id: number;
  slot_utc: string;
  strategy_id: number;
  strategy_name: string;
  asset_label: string | null;
  side: "buy" | "sell" | null;
  state: string;
  reason: string | null;
  plan_amount_eur: number | null;
  requested_eur: number | null;
  filled_quote_eur: number | null;
  filled_base: number | null;
  avg_price: number | null;
  fee: number | null;
  fee_currency: string | null;
  execution_mode: string | null;
  light_rule: TradingLightRule | null;
  price_change_pct: number | null;
};

export type TradingHistory = {
  items: TradingHistoryItem[];
  total: number;
  page: number;
  per_page: number;
};

export type TradingErrorResponse = {
  error: string;
  message: string;
  problems?: string[];
};
