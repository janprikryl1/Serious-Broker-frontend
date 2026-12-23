import type { TFunction } from "i18next";
import type {
  TradingConnectionStatus,
  TradingHistoryItem,
  TradingLightRule,
  TradingOrderMode,
  TradingSide,
  TradingStrategy,
} from "../types/trading.ts";
import { formatEur, formatPercent } from "./format.ts";

/*
 * Codes sent by the API and the worker => English texts, which are the i18n keys.
 * An unknown code falls back to a general text, so a new worker never shows a raw code.
 */

const REASONS: Record<string, string> = {
  light: "The traffic light said not to trade",
  light_invalid: "The traffic light cannot be evaluated",
  reference_missing: "The coin has no all-time high for the traffic light",
  no_eur_pair: "The coin cannot be traded for EUR on Revolut X",
  no_price: "The exchange had no usable price",
  below_minimum: "The amount is below the minimum of the exchange",
  nothing_to_sell: "The strategy has nothing to sell",
  sold_in_slot: "The coin was sold at the same time, so it was not bought",
  sold_all_bought: "Everything the strategy bought was sold",
  sold_all_available: "Less was on the account, everything available was sold",
  not_enough_coins: "There is less of the coin on the account",
  invalid_quantity: "Enter a quantity higher than 0",
  insufficient_eur: "There was not enough EUR on the account",
  less_eur_available: "Reduced, there was less EUR on the account",
  order_limit: "Limited by your limit for one trade",
  daily_limit: "Limited by your daily limit",
  price_moved: "The price moved too far, the rest was not traded",
  maker_not_filled: "Nobody traded at the fee-free price in time, the rest was not traded",
  rejected: "The exchange rejected the order",
  send_failed: "The order could not be sent",
  too_late: "The scheduled time was missed, missed trades are not made up",
  auth_failed: "The API key does not work",
  not_connected: "The Revolut X account was not connected",
  check_on_exchange: "The result is not certain, check it in Revolut X",
  canceled_on_exchange: "The order was cancelled in Revolut X",
  stopped_by_user: "You stopped trading",
  service_disabled: "Trading was switched off by the operator",
  disconnected: "The Revolut X account was disconnected",
  exchange_unavailable: "The exchange was not available",
  not_in_pilot: "Trading is not open for your account yet",
  paused: "Trading was paused",
  consent_outdated: "The new terms were not accepted",
  strategy_changed: "The strategy changed and waits for your confirmation",
  user: "Stopped by you",
  plan_deleted: "The investment plan was deleted",
  account_deleted: "The account was deleted",
  currency_not_eur: "The plan is not in EUR",
  composition_changed: "The coins or their shares have changed",
  repeated_failures: "Three scheduled trades in a row failed",
};

const ERRORS: Record<string, string> = {
  not_available: "Automatic trading is not available",
  not_authenticated: "Please sign in again",
  consent_version_outdated: "The terms have changed. Reload the page and read them again.",
  consent_required: "Please confirm all three consents",
  invalid_api_key: "This does not look like an API key. It has 64 letters and digits.",
  disconnecting: "The previous connection is still being closed. Try again in a moment.",
  orders_in_progress: "An order is in progress. Try again in a few minutes.",
  not_connected: "Connect your Revolut X account first",
  consent_outdated: "The terms have changed. Accept them on the connection page first.",
  plan_not_found: "The investment plan no longer exists",
  already_active: "This plan is already traded automatically",
  composition_changed: "The coins have changed in the meantime. Check the summary again.",
  strategy_not_found: "The strategy no longer exists",
  invalid_order_mode: "Choose how the orders should be placed",
  not_active: "The strategy no longer trades",
  side_not_switchable: "The direction of this strategy cannot be changed",
};

/** The choice offered to the user; the first one is the default. */
export const ORDER_MODES: { value: TradingOrderMode; label: string; description: string }[] = [
  {
    value: "maker_taker",
    label: "With a fee, always trades",
    description: "First an order without a fee. What it does not buy within 90 seconds is traded at the market price for a fee of 0.09 %.",
  },
  {
    value: "maker_only",
    label: "Without a fee, may not trade",
    description: "Only an order without a fee, waiting up to 30 minutes. If the price moves away, part of the trade or all of it is not made.",
  },
];

export const orderModeLabel = (t: TFunction, mode: TradingOrderMode) =>
  t(ORDER_MODES.find((item) => item.value === mode)?.label ?? ORDER_MODES[0].label);

export const sideLabel = (side: TradingSide | undefined) => side === "sell" ? "Sale" : "Purchase";

/** What the strategy does. One with a sell traffic light both buys and sells. */
export const directionLabel = ({ side, sell_traffic_light_id: sellLight }: Pick<TradingStrategy, "side" | "sell_traffic_light_id">) =>
  side !== "sell" && sellLight ? "Purchase and sale" : sideLabel(side);

const PROBLEMS: Record<string, string> = {
  invalid_buy_light: "The buy traffic light does not exist",
  invalid_sell_light: "The sell traffic light does not exist",
  currency_not_eur: "Only plans in EUR can be traded. Change the currency of the plan.",
  invalid_amount: "Enter an amount higher than 0",
  coin_below_minimum: "The amount is too small to meet the exchange minimum after rounding",
  coin_not_enough_coins: "You want to sell more than is on the account",
  coin_invalid_quantity: "Enter a quantity higher than 0",
  coin_no_eur_pair: "The coin cannot be traded for EUR on Revolut X",
  value_checked_when_selling: "The value in EUR and your limits are checked against the price at the moment of the sale.",
  invalid_schedule: "Choose the day and the hour",
  too_many_coins: "There can be at most 30 coins",
  coin_not_on_account: "Some of the coins are not on the account now. If they are still missing at the time of the sale, it is skipped.",
  no_tradable_coin: "None of the coins can be traded",
  above_order_limit: "One trade is above your limit and would be reduced to it",
  above_daily_limit: "The total is above your daily limit, some coins would not be traded",
};

const CONNECTION_REASONS: Record<string, string> = {
  auth_failed: "Revolut X refused the key. Check that the key is active, has not expired, has spot trading allowed and that you copied our whole public key into it. Then insert the API key again.",
  key_unreadable: "The key could not be read. Please insert it again.",
  key_used_elsewhere: "This key is already used by another Serious Broker account. Create a separate key for this account.",
  signing_key_changed: "We have replaced our public key. Upload the new one to Revolut X, create a new API key and insert it here.",
};

export const reasonText = (t: TFunction, reason: string | null) =>
  reason ? t(REASONS[reason] ?? "Unknown reason") : "";

export const problemText = (t: TFunction, problem: string) => t(PROBLEMS[problem] ?? "Unknown reason");

export const connectionReasonText = (t: TFunction, reason: string | null) =>
  t(CONNECTION_REASONS[reason ?? ""] ?? "The connection does not work. Please insert the API key again.");

export const errorText = (t: TFunction, error: { error: string; problems?: string[] } | null) => {
  if (!error) return t("Check internet connection");
  if (error.problems?.length) return error.problems.map((problem) => problemText(t, problem)).join(" ");
  return t(ERRORS[error.error] ?? "Something went wrong. Please try again.");
};

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export const scheduleText = (
  t: TFunction,
  { frequency, day_of_period: day, hour }: Pick<TradingStrategy, "frequency" | "day_of_period" | "hour">,
) => {
  const time = `${String(hour ?? 0).padStart(2, "0")}:00`;
  if (frequency === "once") return t("Once, right away");
  if (frequency === "day") return t("Every day at {{time}}", { time });
  if (frequency === "week") return t("Every week, {{day}} at {{time}}", { day: t(WEEKDAYS[(day ?? 1) - 1]), time });
  if (frequency === "month") return t("Monthly on day {{day}} at {{time}}", { day, time });
  return "-";
};

const lightText = (t: TFunction, language: string, item: TradingHistoryItem, rule: TradingLightRule) => {
  const change = Math.abs(item.price_change_pct ?? 0);
  const values = { change: formatPercent(change / 100, language), action: formatPercent(Number(rule.action_pct) / 100, language) };
  const fromAth = rule.reference !== "initial";
  const dropped = (item.price_change_pct ?? 0) < 0;
  const move = dropped
    ? t(fromAth ? "{{change}} below the all-time high" : "{{change}} below the initial price", values)
    : t(fromAth ? "{{change}} above the all-time high" : "{{change}} above the initial price", values);
  const buy = item.side === "buy";
  const action = {
    normally: t(buy ? "bought normally" : "sold normally"),
    more: t(buy ? "bought for {{action}} more" : "sold for {{action}} more", values),
    less: t(buy ? "bought for {{action}} less" : "sold for {{action}} less", values),
    dont: t(buy ? "not bought" : "not sold"),
  }[rule.action];
  return `${t("Traffic light")}: ${move}, ${action}`;
};

/** Why the trade looks the way it does, in sentences. */
export const historyDetails = (t: TFunction, language: string, item: TradingHistoryItem): string[] => {
  const details: string[] = [];
  if (item.light_rule) details.push(lightText(t, language, item, item.light_rule));
  if (item.reason && !(item.reason === "light" && item.light_rule)) details.push(reasonText(t, item.reason));
  if (item.plan_amount_eur !== null && item.requested_eur !== null && item.requested_eur !== item.plan_amount_eur) {
    details.push(t("Planned {{planned}}, ordered {{ordered}}", {
      planned: formatEur(item.plan_amount_eur, language),
      ordered: formatEur(item.requested_eur, language),
    }));
  }
  return details;
};

type StateLook = { label: string; tone: "good" | "bad" | "neutral" | "waiting" };

const STATES: Record<string, StateLook> = {
  planned: { label: "In progress", tone: "waiting" },
  maker_sending: { label: "In progress", tone: "waiting" },
  maker_open: { label: "In progress", tone: "waiting" },
  canceling: { label: "In progress", tone: "waiting" },
  taker_sending: { label: "In progress", tone: "waiting" },
  filled: { label: "Done", tone: "good" },
  partial: { label: "Partly done", tone: "good" },
  canceled: { label: "Cancelled", tone: "neutral" },
  skipped: { label: "Skipped", tone: "neutral" },
  missed: { label: "Missed", tone: "neutral" },
  failed: { label: "Failed", tone: "bad" },
};

export const stateLook = (state: string): StateLook => STATES[state] ?? { label: "Unknown", tone: "neutral" };

const STRATEGY_STATES: Record<TradingStrategy["status"], StateLook> = {
  active: { label: "Trading", tone: "good" },
  paused: { label: "Paused", tone: "waiting" },
  needs_confirmation: { label: "Needs your confirmation", tone: "bad" },
  finished: { label: "Finished", tone: "neutral" },
  stopped: { label: "Stopped", tone: "neutral" },
};

/** An active strategy waits while trading as a whole does not run. */
export const strategyLook = (status: TradingStrategy["status"], isRunning: boolean): StateLook =>
  status === "active" && !isRunning ? { label: "Waiting", tone: "waiting" } : STRATEGY_STATES[status];

const CONNECTION_STATES: Record<TradingConnectionStatus, StateLook> = {
  pending: { label: "Verifying", tone: "waiting" },
  verified: { label: "Connected", tone: "good" },
  error: { label: "Does not work", tone: "bad" },
  disconnecting: { label: "Disconnecting", tone: "waiting" },
  disconnected: { label: "Not connected", tone: "neutral" },
};

export const connectionLook = (status: TradingConnectionStatus): StateLook => CONNECTION_STATES[status];
