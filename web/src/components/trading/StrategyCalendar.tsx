import { FC } from "react";
import { useTranslation } from "react-i18next";
import { FaTrafficLight } from "react-icons/fa6";
import { formatEur } from "../../utils/trading/format.ts";
import { directionLabel } from "../../utils/trading/texts.ts";
import type { TradingStrategy } from "../../utils/types/trading.ts";

const DAY_MS = 86_400_000;
const DAYS = 7;

/** Prague date and hour of an instant as "YYYY-MM-DD HH", which sorts like the time itself. */
const pragueKey = (instant: Date) => {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/Prague", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23",
    }).formatToParts(instant).map((part) => [part.type, part.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}`;
};

type Day = { date: string; isoWeekday: number; dayOfMonth: number; label: Date };

/** The coming days in Prague. Calendar arithmetic in UTC, which has no daylight saving time. */
const comingDays = (): Day[] => {
  const start = Date.parse(`${pragueKey(new Date()).slice(0, 10)}T00:00:00Z`);
  return Array.from({ length: DAYS }, (_, i) => {
    const day = new Date(start + i * DAY_MS);
    return { date: day.toISOString().slice(0, 10), isoWeekday: day.getUTCDay() || 7, dayOfMonth: day.getUTCDate(), label: day };
  });
};

/** The same rule as the worker's schedule.py: every day, a weekday (1 = Monday) or a day of the month. */
const runsOn = (strategy: TradingStrategy, day: Day) =>
  strategy.frequency === "day"
  || (strategy.frequency === "week" && day.isoWeekday === strategy.day_of_period)
  || (strategy.frequency === "month" && day.dayOfMonth === strategy.day_of_period);

type Entry = { hour: string; strategy: TradingStrategy };

const entriesOf = (strategies: TradingStrategy[], day: Day): Entry[] =>
  strategies.flatMap((strategy) => {
    const next = pragueKey(new Date(strategy.next_slot_utc!));
    if (strategy.frequency === "once") return next.startsWith(day.date) ? [{ hour: next.slice(11), strategy }] : [];
    const hour = String(strategy.hour ?? 0).padStart(2, "0");
    // A slot before the next one has already been traded today, or the strategy starts later.
    return runsOn(strategy, day) && `${day.date} ${hour}` >= next ? [{ hour, strategy }] : [];
  }).sort((a, b) => a.hour.localeCompare(b.hour));

type Props = { strategies: TradingStrategy[] };

/** What the running strategies will trade in the coming week. */
export const StrategyCalendar: FC<Props> = ({ strategies }) => {
  const { t, i18n: { language } } = useTranslation();
  const scheduled = strategies.filter((strategy) => strategy.status === "active" && strategy.next_slot_utc);
  if (scheduled.length === 0) return null;

  const weekday = new Intl.DateTimeFormat(language, { timeZone: "UTC", weekday: "short" });
  const date = new Intl.DateTimeFormat(language, { timeZone: "UTC", day: "numeric", month: "numeric" });
  const days = comingDays();
  const hasLights = scheduled.some((strategy) => strategy.buy_traffic_light_id !== null || strategy.sell_traffic_light_id !== null);

  return (
    <section className="tw-mb-6" aria-label={t("Next 7 days")}>
      <h5 className="tw-mb-3 tw-text-sm tw-font-normal tw-text-stone-400 sm:tw-text-base">{t("Next 7 days")}</h5>
      <ol className="tw-m-0 tw-grid tw-list-none tw-grid-cols-1 tw-gap-2 tw-p-0 sm:tw-grid-cols-7">
        {days.map((day, i) => {
          const entries = entriesOf(scheduled, day);
          return (
            <li
              key={day.date}
              // Empty days only take room on a phone.
              className={`tw-rounded-lg tw-border tw-border-solid tw-p-2 sm:tw-min-h-[110px] ${i === 0 ? "tw-border-secondary" : "tw-border-stone-600"} ${entries.length === 0 ? "tw-hidden sm:tw-block" : ""}`}
            >
              <div className="tw-mb-2 tw-flex tw-items-baseline tw-justify-between tw-gap-1 tw-text-xs">
                <span className={i === 0 ? "tw-font-semibold tw-text-[var(--secondary-color)]" : "tw-text-stone-400"}>
                  {i === 0 ? t("Today") : weekday.format(day.label)}
                </span>
                <span className="tw-text-stone-400">{date.format(day.label)}</span>
              </div>
              <ul className="tw-m-0 tw-flex tw-list-none tw-flex-col tw-gap-1 tw-p-0">
                {entries.map(({ hour, strategy }) => (
                  <li key={strategy.id} className="tw-rounded-md tw-bg-tertiary tw-px-2 tw-py-1 tw-text-xs" title={strategy.name}>
                    <div className="tw-flex tw-items-center tw-gap-1 tw-font-semibold">
                      {hour}:00
                      {(strategy.buy_traffic_light_id !== null || strategy.sell_traffic_light_id !== null) && (
                        <FaTrafficLight className="tw-text-[var(--secondary-color)]" aria-label={t("Traffic light")} />
                      )}
                    </div>
                    <div className="tw-truncate">{strategy.name}</div>
                    <div className="tw-text-stone-400">
                      {strategy.side === "sell" && strategy.frequency === "once"
                        ? t("One-time sale")
                        : `${t(directionLabel(strategy))} ${formatEur(strategy.amount_eur, language)}`}
                    </div>
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ol>
      {hasLights && (
        <p className="tw-mb-0 tw-mt-2 tw-text-xs tw-text-stone-400">
          <FaTrafficLight className="tw-mr-1 tw-text-[var(--secondary-color)]" aria-hidden="true" />
          {t("With a traffic light, the amount may change or the trade may be skipped.")}
        </p>
      )}
    </section>
  );
};
