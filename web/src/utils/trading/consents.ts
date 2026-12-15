import type { TradingConsents } from "../types/trading.ts";

/** No consent may be ticked in advance. */
export const NO_CONSENTS: TradingConsents = { terms: false, risk: false, no_withdrawal: false };
