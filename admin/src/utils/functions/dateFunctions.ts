import { format } from "date-fns"

const czechDateTimeFormatter = new Intl.DateTimeFormat("cs-CZ", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "Europe/Prague",
  timeZoneName: "short",
})

/** Datum a čas v pásmu ČR včetně aktuální zkratky SEČ/SELČ. */
export const toCzechDateFormat = (dateRaw: string): string =>
  czechDateTimeFormatter.format(new Date(dateRaw))

export const toCzechDate = (dateRaw: string | Date): string =>
  format(new Date(dateRaw), "dd. MM. yyyy")
