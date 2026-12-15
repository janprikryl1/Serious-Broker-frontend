/** Trading happens at Prague time, wherever the reader is. */
const TIME_ZONE = "Europe/Prague";

export const formatEur = (value: number, language: string) =>
  new Intl.NumberFormat(language, { style: "currency", currency: "EUR" }).format(value);

/** Prices of coins range from fractions of a cent to tens of thousands. */
export const formatPrice = (value: number, language: string) =>
  new Intl.NumberFormat(language, { style: "currency", currency: "EUR", maximumSignificantDigits: 6 }).format(value);

export const formatAmount = (value: number, language: string) =>
  new Intl.NumberFormat(language, { maximumSignificantDigits: 8 }).format(value);

export const formatPercent = (share: number, language: string) =>
  new Intl.NumberFormat(language, { style: "percent", maximumFractionDigits: 2 }).format(share);

export const formatDateTime = (iso: string, language: string) =>
  new Intl.DateTimeFormat(language, {
    timeZone: TIME_ZONE,
    weekday: "short",
    day: "numeric",
    month: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
