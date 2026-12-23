import { FC, FormEvent, useEffect, useRef, useState } from "react";
import { Form } from "react-bootstrap";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { FiMinusCircle, FiPlusCircle, FiTrash2 } from "react-icons/fi";
import { Button, ButtonColor } from "../reusable/Button.tsx";
import { GlassCard } from "../reusable/GlassCard.tsx";
import { TradingPreviewModal } from "./TradingPreviewModal.tsx";
import { TrafficLightsSection } from "../trafficLight/TrafficLightsSection.tsx";
import { routes } from "../../utils/constants";
import { TrafficLightReference } from "../../utils/enums/TrafficLight.ts";
import { getTrafficLights } from "../../utils/api/trafficLightsService.ts";
import { createStrategyFromForm, previewForm } from "../../utils/api/tradingService.ts";
import { useTradingConnection, useTradingPairs } from "../../utils/hooks/queries/useTrading.ts";
import { formatEur } from "../../utils/trading/format.ts";
import type { TradingFormStrategy, TradingFrequency, TradingSide } from "../../utils/types/trading.ts";

type CoinRow = { asset_label: string; percent: string };
type SellRow = { asset_label: string; base: string; available: number };
/** fixed: the same amount on schedule. light: a traffic light decides at each slot. once: right away. */
type StrategyKind = "fixed" | "light" | "once";

const KINDS: { kind: StrategyKind; title: string; description: string }[] = [
  { kind: "fixed", title: "Regularly", description: "Buys or sells for the same amount on a schedule." },
  { kind: "light", title: "By a traffic light", description: "Buys more, less or sells according to the price." },
  { kind: "once", title: "Once", description: "A single purchase or sale right away." },
];

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const MONTH_DAYS = Array.from({ length: 28 }, (_, i) => i + 1);

const EMPTY = {
  kind: "" as StrategyKind | "",
  side: "buy" as TradingSide,
  name: "",
  amount: "",
  frequency: "" as TradingFrequency | "",
  day: "",
  hour: "",
  buyLight: "",
  sellLight: "",
};

const spreadEvenly = (coins: CoinRow[]): CoinRow[] => {
  const base = Math.floor(100 / coins.length);
  const rest = 100 % coins.length;
  return coins.map((coin, i) => ({ ...coin, percent: String(base + (i < rest ? 1 : 0)) }));
};

const toNumber = (value: string) => (value === "" ? null : Number(value));

/** A coin chosen elsewhere on the page, e.g. in the balances. */
export type StrategyPrefill = { side: TradingSide; asset: string; key: number };

/** The simple way: coins, amount and schedule without an investment plan. Nothing is preselected. */
export const NewStrategyForm: FC<{ prefill?: StrategyPrefill | null }> = ({ prefill }) => {
  const { t, i18n } = useTranslation();
  const { data: pairs } = useTradingPairs(true);
  const { data: connection } = useTradingConnection(true);
  const { data: lights = [] } = useQuery({
    queryKey: ["traffic-lights"],
    queryFn: async () => (await getTrafficLights()).data,
    staleTime: 0,
  });

  const [coins, setCoins] = useState<CoinRow[]>([]);
  const [sellCoins, setSellCoins] = useState<SellRow[]>([]);
  const [form, setForm] = useState(EMPTY);
  const [previewed, setPreviewed] = useState<TradingFormStrategy | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const { kind, side, name, amount, frequency, day, hour, buyLight, sellLight } = form;
  const change = (values: Partial<typeof EMPTY>) => setForm((prev) => ({ ...prev, ...values }));
  const chooseKind = (next: StrategyKind) => change({
    kind: next,
    side: "buy",
    // A traffic light reacts at each slot, so a daily slot is offered first.
    frequency: next === "once" ? "once" : next === "light" ? "day" : "",
    day: "",
    buyLight: "",
    sellLight: "",
  });

  const isPeriodic = kind === "fixed" || kind === "light";
  const usesLights = kind === "light";
  // Once: quantities of coins on the account. Regularly: coins worth the amount, filled in like a purchase.
  const isOnceSell = kind === "once" && side === "sell";
  const isRegularSell = kind === "fixed" && side === "sell";
  const amountLabel = usesLights
    ? t("Base amount (EUR)")
    : kind === "once" ? t("Amount (EUR)") : isRegularSell ? t("Amount for each sale (EUR)") : t("Amount for each purchase (EUR)");
  // Only coins that are on the account and can be sold for EUR.
  const holdings = (connection?.balances ?? []).filter((balance) =>
    balance.available > 0 && balance.asset !== "EUR" && pairs?.some((pair) => pair.asset_label === balance.asset));
  const sellComplete = sellCoins.length > 0
    && sellCoins.every((coin) => Number(coin.base) > 0 && Number(coin.base) <= coin.available);
  const needsDay = frequency === "week" || frequency === "month";
  const percentSum = coins.reduce((sum, coin) => sum + (Number(coin.percent) || 0), 0);
  const isWholeSum = Math.abs(percentSum - 100) < 0.01;
  const pairOf = (label: string) => pairs?.find((pair) => pair.asset_label === label);
  const needsAth = usesLights && lights.some((light) =>
    [buyLight, sellLight].includes(String(light.id)) && light.reference === TrafficLightReference.ATH);
  const withoutAth = needsAth ? coins.filter((coin) => pairOf(coin.asset_label)?.has_ath === false) : [];
  const tooSmall = Number(amount) > 0
    ? coins.filter((coin) => (Number(amount) * Number(coin.percent)) / 100 < (pairOf(coin.asset_label)?.min_amount_eur ?? 0))
    : [];

  const isComplete = coins.length > 0
    && coins.every((coin) => Number(coin.percent) > 0)
    && isWholeSum
    && Number(amount) > 0
    && tooSmall.length === 0
    && frequency !== ""
    && (!isPeriodic || hour !== "")
    && (!usesLights || buyLight !== "" || sellLight !== "")
    && (!needsDay || day !== "");

  const removeCoin = (label: string) => setCoins((prev) => {
    const rest = prev.filter((coin) => coin.asset_label !== label);
    return rest.length > 0 ? spreadEvenly(rest) : rest;
  });

  // biome-ignore lint/correctness/useExhaustiveDependencies: apply each choice once, when it is made
  useEffect(() => {
    if (!prefill) return;
    setForm({ ...EMPTY, kind: "once", frequency: "once", side: prefill.side });
    if (prefill.side === "sell") {
      const balance = connection?.balances.find((b) => b.asset === prefill.asset);
      setCoins([]);
      setSellCoins(balance ? [{ asset_label: balance.asset, base: "", available: balance.available }] : []);
    } else {
      setSellCoins([]);
      setCoins([{ asset_label: prefill.asset, percent: "100" }]);
    }
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [prefill?.key]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (isOnceSell) {
      if (!sellComplete) return;
      setPreviewed({
        name: name.trim(),
        side: "sell",
        coins: sellCoins.map((coin) => ({ asset_label: coin.asset_label, allocation: 1, sell_base: coin.base })),
        amount_eur: 0,
        frequency: "once",
        day_of_period: null,
        hour: null,
        buy_traffic_light_id: null,
        sell_traffic_light_id: null,
      });
      return;
    }
    if (!isComplete) return;
    setPreviewed({
      name: name.trim(),
      side,
      coins: coins.map((coin) => ({ asset_label: coin.asset_label, allocation: Number(coin.percent) })),
      amount_eur: Number(amount),
      frequency,
      day_of_period: needsDay ? toNumber(day) : null,
      hour: isPeriodic ? toNumber(hour) : null,
      buy_traffic_light_id: usesLights ? toNumber(buyLight) : null,
      sell_traffic_light_id: usesLights ? toNumber(sellLight) : null,
    });
  };

  const reset = () => {
    setPreviewed(null);
    setCoins([]);
    setSellCoins([]);
    setForm(EMPTY);
  };

  if (pairs?.length === 0) {
    return <p className="tw-mb-0">{t("The list of coins has not been loaded from the exchange yet. Try again later.")}</p>;
  }

  return (
    <>
      <form ref={formRef} onSubmit={submit} className="tw-flex tw-scroll-mt-24 tw-flex-col tw-gap-8">
        <div className="tw-flex tw-flex-col tw-gap-3">
          <span className="gray-2-color-text tw-text-xs sm:tw-text-sm">{t("Type of strategy")}</span>
          <div className="tw-grid tw-grid-cols-1 tw-gap-3 md:tw-grid-cols-3" role="radiogroup" aria-label={t("Type of strategy")}>
            {KINDS.map((option) => {
              const selected = kind === option.kind;
              return (
                <button
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  key={option.kind}
                  onClick={() => chooseKind(option.kind)}
                  className={`tw-flex tw-flex-col tw-gap-1 tw-rounded-xl tw-border tw-border-solid tw-px-4 tw-py-3 tw-text-start tw-text-white tw-transition-colors tw-duration-300 ${
                    selected
                      ? "tw-border-secondary tw-bg-[var(--secondary-color-transparent-50)]"
                      : "tw-border-stone-500 tw-border-opacity-30 tw-bg-transparent hover:tw-bg-[var(--tertiary-color)]"
                  }`}
                >
                  <span className="tw-text-base sm:tw-text-lg">{t(option.title)}</span>
                  <span className="tw-text-xs tw-text-stone-300 sm:tw-text-sm">{t(option.description)}</span>
                </button>
              );
            })}
          </div>
        </div>

        {kind !== "" && (
        <>
        <div className="tw-flex tw-flex-col tw-gap-3 xl:tw-w-1/2">
          <label htmlFor="strategy-name" className="gray-2-color-text tw-text-xs sm:tw-text-sm">{t("Name (optional)")}</label>
          <input
            id="strategy-name"
            type="text"
            maxLength={255}
            className="form-control outline-input tw-text-sm sm:tw-text-base"
            value={name}
            onChange={(e) => change({ name: e.target.value })}
          />
        </div>

        {!usesLights && (
          <div className="tw-flex tw-flex-col tw-gap-3">
            <span className="gray-2-color-text tw-text-xs sm:tw-text-sm">{t("Buy or sell")}</span>
            <div
              role="radiogroup"
              aria-label={t("Buy or sell")}
              className="tw-flex tw-w-full tw-gap-1 tw-rounded-xl tw-border tw-border-solid tw-border-stone-500 tw-border-opacity-30 tw-p-1 sm:tw-w-80"
            >
              {(["buy", "sell"] as TradingSide[]).map((option) => {
                const selected = side === option;
                const Icon = option === "buy" ? FiPlusCircle : FiMinusCircle;
                return (
                  <button
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    key={option}
                    onClick={() => change({ side: option })}
                    className={`tw-flex tw-flex-1 tw-items-center tw-justify-center tw-gap-2 tw-rounded-lg tw-border-0 tw-px-4 tw-py-2 tw-text-sm tw-transition-colors tw-duration-300 sm:tw-text-base ${
                      selected
                        ? "tw-bg-secondary tw-font-semibold tw-text-[var(--primary-color)]"
                        : "tw-bg-transparent tw-text-stone-300 hover:tw-bg-[var(--tertiary-color)] hover:tw-text-white"
                    }`}
                  >
                    <Icon size={18} />
                    {option === "buy" ? t("Buy") : t("Sell")}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {isOnceSell ? (
        <div className="tw-flex tw-flex-col tw-gap-3">
          <label htmlFor="strategy-sell-coin" className="gray-2-color-text tw-text-xs sm:tw-text-sm">{t("Coins to sell")}</label>
          <GlassCard className="tw-mx-0 tw-my-0 tw-w-full tw-px-0 tw-py-3">
            {sellCoins.map((coin) => {
              const tooMuch = Number(coin.base) > coin.available;
              return (
                <div
                  key={coin.asset_label}
                  className="tw-mx-auto tw-flex tw-w-[93%] tw-flex-wrap tw-items-center tw-gap-3 tw-border-0 tw-border-b tw-border-solid tw-border-stone-400 tw-border-opacity-30 tw-py-2"
                >
                  <span className="tw-flex-1 tw-text-base sm:tw-text-lg">{coin.asset_label}</span>
                  <span className="tw-text-xs tw-text-stone-400 sm:tw-text-sm">
                    {t("{{quantity}} available", { quantity: coin.available.toLocaleString(i18n.language, { maximumFractionDigits: 18 }) })}
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={coin.available}
                    step="any"
                    inputMode="decimal"
                    aria-label={`${t("Quantity to sell")} ${coin.asset_label}`}
                    className={`outline-input tw-w-[140px] tw-text-end tw-text-sm sm:tw-text-base ${tooMuch ? "!tw-outline-red" : ""}`}
                    value={coin.base}
                    onChange={(e) => setSellCoins((prev) => prev.map((c) => c.asset_label === coin.asset_label ? { ...c, base: e.target.value } : c))}
                  />
                  <button
                    type="button"
                    className="btn-raw tw-text-sm gold-color-text tw-underline"
                    onClick={() => setSellCoins((prev) => prev.map((c) => c.asset_label === coin.asset_label ? { ...c, base: String(c.available) } : c))}
                  >
                    {t("All")}
                  </button>
                  <button
                    type="button"
                    className="btn-raw tw-flex tw-items-center tw-text-stone-400 hover:tw-text-red"
                    aria-label={`${t("Remove")} ${coin.asset_label}`}
                    title={t("Remove")}
                    onClick={() => setSellCoins((prev) => prev.filter((c) => c.asset_label !== coin.asset_label))}
                  >
                    <FiTrash2 size={18} />
                  </button>
                </div>
              );
            })}
            {holdings.length === 0 ? (
              <p className="tw-mx-auto tw-mb-0 tw-w-[93%] tw-text-stone-400">{t("There is no coin on the account that could be sold for EUR.")}</p>
            ) : (
              <Form.Select
                id="strategy-sell-coin"
                className={`select-box-outline tw-mx-[3.5%] tw-w-[93%] sm:tw-w-64 tw-text-sm sm:tw-text-base ${sellCoins.length > 0 ? "tw-mt-3" : ""}`}
                value=""
                onChange={(e) => {
                  const balance = holdings.find((h) => h.asset === e.target.value);
                  if (balance) setSellCoins((prev) => [...prev, { asset_label: balance.asset, base: "", available: balance.available }]);
                }}
              >
                <option value="">{t("Add a coin")}</option>
                {holdings.filter((h) => !sellCoins.some((c) => c.asset_label === h.asset)).map((h) => (
                  <option key={h.asset} value={h.asset}>{h.asset}</option>
                ))}
              </Form.Select>
            )}
          </GlassCard>
          {sellCoins.some((coin) => Number(coin.base) > coin.available) && (
            <p className="tw-mb-0 tw-text-sm tw-text-red">{t("You want to sell more than is on the account")}</p>
          )}
        </div>
        ) : (
        <div className="tw-flex tw-flex-col tw-gap-3">
          <label htmlFor="strategy-coin" className="gray-2-color-text tw-text-xs sm:tw-text-sm">{t("Coins and their shares")}</label>
          <GlassCard className="tw-mx-0 tw-my-0 tw-w-full tw-px-0 tw-py-3">
            {coins.map((coin) => (
              <div
                key={coin.asset_label}
                className="tw-mx-auto tw-flex tw-w-[93%] tw-items-center tw-gap-3 tw-border-0 tw-border-b tw-border-solid tw-border-stone-400 tw-border-opacity-30 tw-py-2"
              >
                <span className="tw-flex-1 tw-text-base sm:tw-text-lg">{coin.asset_label}</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step="0.01"
                  inputMode="decimal"
                  aria-label={`${t("Share in %")} ${coin.asset_label}`}
                  className="outline-input tw-w-[90px] tw-text-end tw-text-sm sm:tw-text-base"
                  value={coin.percent}
                  onChange={(e) => setCoins((prev) => prev.map((c) => c.asset_label === coin.asset_label ? { ...c, percent: e.target.value } : c))}
                />
                <span className="fw-bold">%</span>
                <button
                  type="button"
                  className="btn-raw tw-flex tw-items-center tw-text-stone-400 hover:tw-text-red"
                  aria-label={`${t("Remove")} ${coin.asset_label}`}
                  title={t("Remove")}
                  onClick={() => removeCoin(coin.asset_label)}
                >
                  <FiTrash2 size={18} />
                </button>
              </div>
            ))}
            <Form.Select
              id="strategy-coin"
              className={`select-box-outline tw-mx-[3.5%] tw-w-[93%] sm:tw-w-64 tw-text-sm sm:tw-text-base ${coins.length > 0 ? "tw-mt-3" : ""}`}
              value=""
              disabled={!pairs}
              onChange={(e) => setCoins((prev) => spreadEvenly([...prev, { asset_label: e.target.value, percent: "" }]))}
            >
              <option value="">{t("Add a coin")}</option>
              {pairs?.filter((pair) => !coins.some((coin) => coin.asset_label === pair.asset_label)).map((pair) => (
                <option key={pair.asset_label} value={pair.asset_label}>
                  {pair.asset_label} ({t("from {{amount}}", { amount: formatEur(pair.min_amount_eur, i18n.language) })})
                </option>
              ))}
            </Form.Select>
          </GlassCard>
          {coins.length > 0 && !isWholeSum && (
            <p className="tw-mb-0 tw-text-sm tw-text-red">
              {t("The shares must add up to 100 %. Now they are {{sum}} %.", { sum: Math.round(percentSum * 100) / 100 })}
            </p>
          )}
        </div>
        )}

        <hr className="tw-my-0 tw-text-secondary" />

        <div className="tw-flex tw-flex-col tw-gap-10 md:tw-flex-row md:tw-gap-20">
          <div className="tw-flex tw-flex-col tw-gap-6">
            <h6 className="tw-mb-0 tw-pb-0 tw-text-sm sm:tw-text-base lg:tw-text-lg">{kind === "once" ? t("When") : t("How often")}</h6>
            {kind === "once" ? (
              <span className="gray-3-color-text tw-text-sm sm:tw-text-base">{t("Right away, after you confirm the summary.")}</span>
            ) : (
            <Form.Select
              id="strategy-frequency"
              aria-label={t("How often")}
              className="select-box-outline tw-w-full sm:tw-w-64 tw-text-sm sm:tw-text-base"
              value={frequency}
              onChange={(e) => change({ frequency: e.target.value as TradingFrequency | "", day: "" })}
            >
              <option value="">{t("Choose")}</option>
              <option value="day">{t("Every day")}</option>
              <option value="week">{t("Every week")}</option>
              <option value="month">{t("Every month")}</option>
            </Form.Select>
            )}

            {needsDay && (
              <div className="tw-flex tw-flex-col tw-gap-3">
                <span className="gray-3-color-text tw-text-sm sm:tw-text-base">
                  {frequency === "week" ? t("Select day of the week:") : t("Select day of the month:")}
                </span>
                {frequency === "week" ? (
                  <div className="day-select-wrapper">
                    <div className="day-select-flex">
                      {WEEKDAYS.map((weekday, i) => (
                        <button
                          type="button"
                          key={weekday}
                          aria-pressed={day === String(i + 1)}
                          className={`day-select-item btn-raw ${day === String(i + 1) ? "selected" : ""}`}
                          onClick={() => change({ day: String(i + 1) })}
                        >
                          {t(weekday.substring(0, 3))}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="day-select-grid">
                    {MONTH_DAYS.map((monthDay) => (
                      <button
                        type="button"
                        key={monthDay}
                        aria-pressed={day === String(monthDay)}
                        className={`day-select-grid-item btn-raw ${day === String(monthDay) ? "selected" : ""}`}
                        onClick={() => change({ day: String(monthDay) })}
                      >
                        {monthDay}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {isPeriodic && (
              <div className="tw-flex tw-flex-col tw-gap-3">
                <label htmlFor="strategy-hour" className="gray-3-color-text tw-text-sm sm:tw-text-base">{t("Hour")}</label>
                <div className="tw-flex tw-items-center tw-gap-2">
                  <input
                    id="strategy-hour"
                    type="number"
                    min={0}
                    max={23}
                    step={1}
                    inputMode="numeric"
                    className="outline-input tw-w-[80px] tw-text-center tw-text-sm sm:tw-text-base"
                    value={hour}
                    onChange={(e) => {
                      const value = e.target.value;
                      if (value === "" || (/^\d{1,2}$/.test(value) && Number(value) <= 23)) change({ hour: value === "" ? "" : String(Number(value)) });
                    }}
                  />
                  <span className="fw-bold tw-text-sm sm:tw-text-base">:00</span>
                </div>
              </div>
            )}
          </div>

          {!isOnceSell && (
          <div className="tw-flex tw-flex-col tw-gap-6">
            <h6 className="tw-mb-0 tw-pb-0 tw-text-sm sm:tw-text-base lg:tw-text-lg">
              {amountLabel}
            </h6>
            <div className="tw-flex tw-items-center tw-gap-3">
              <input
                id="strategy-amount"
                type="number"
                min={0.01}
                max={1000000}
                step="0.01"
                inputMode="decimal"
                aria-label={amountLabel}
                className="outline-input tw-w-full sm:tw-w-[170px] tw-text-sm sm:tw-text-base"
                value={amount}
                onChange={(e) => change({ amount: e.target.value })}
              />
              <span className="fw-bold tw-text-sm sm:tw-text-base">EUR</span>
            </div>
            {usesLights && (
              <span className="gray-3-color-text tw-text-sm sm:tw-text-base">
                {t("The traffic light multiplies this amount: for example +20 % on a drop, or the share to sell on a rise.")}
              </span>
            )}
            {isRegularSell && (
              <span className="gray-3-color-text tw-text-sm sm:tw-text-base">
                {t("Each time, coins worth this amount are sold from your Revolut X account.")}
              </span>
            )}
            {tooSmall.length > 0 && (
              <p className="tw-mb-0 tw-text-sm tw-text-red">
                {t("The amount is too small to meet the exchange minimum after rounding")}: {tooSmall.map((coin) => coin.asset_label).join(", ")}
              </p>
            )}
          </div>
          )}
        </div>

        {usesLights && (
          <>
            <hr className="tw-my-0 tw-text-secondary" />
            <div className="tw-flex tw-flex-col tw-gap-3">
              <div className="tw-rounded-xl tw-border tw-border-solid tw-border-secondary tw-border-opacity-40 tw-px-4 tw-py-3 tw-text-sm sm:tw-text-base">
                <strong className="gold-color-text">{t("When is the traffic light checked?")}</strong>{" "}
                {t("Only at the time of the strategy, not continuously. At the chosen hour the current price is compared with the reference of the traffic light (the all-time high, or the price the strategy bought at), and the matching rule decides whether to buy more, less, nothing, or to sell. A swing between two times that recovers before the next one is not noticed. That is why every day is offered first.")}
              </div>
              <TrafficLightsSection
                selectedBuyId={toNumber(buyLight)}
                selectedSellId={toNumber(sellLight)}
                onSelectBuy={(id) => change({ buyLight: id === null ? "" : String(id) })}
                onSelectSell={(id) => change({ sellLight: id === null ? "" : String(id) })}
              />
              {buyLight === "" && sellLight === "" && (
                <p className="tw-mb-0 tw-text-sm tw-text-red">{t("Choose at least one traffic light.")}</p>
              )}
              <p className="tw-mb-0 gray-3-color-text tw-text-sm sm:tw-text-base">
                {t("Without a sell traffic light nothing is ever sold.")}{" "}
                <Link to={routes.profile.myTrafficLights} className="gold-color-text tw-underline">{t("My Market Traffic Lights")}</Link>
              </p>
              {withoutAth.length > 0 && (
                <p className="tw-mb-0 tw-text-sm tw-text-red">
                  {t("These coins have no all-time high and would not be traded with the selected traffic light")}: {withoutAth.map((coin) => coin.asset_label).join(", ")}
                </p>
              )}
            </div>
          </>
        )}

        </>
        )}

        {/* Until a type is chosen there is nothing to summarise or clear. */}
        {kind !== "" && (
          <div className="tw-flex tw-flex-wrap tw-justify-center tw-gap-3">
            <Button type="submit" disabled={isOnceSell ? !sellComplete : !isComplete} className="tw-px-10 tw-text-sm sm:tw-text-base">{t("Show the summary")}</Button>
            <Button color={ButtonColor.gray1} fontColor="var(--white-color)" onClick={reset} className="tw-text-sm sm:tw-text-base">{t("Clear")}</Button>
          </div>
        )}
      </form>

      {previewed && (
        <TradingPreviewModal
          title={previewed.name || t("New strategy")}
          schedule={previewed}
          hasSellLight={previewed.sell_traffic_light_id !== null}
          loadPreview={() => previewForm(previewed)}
          activate={(hash, orderMode) => createStrategyFromForm(previewed, hash, orderMode)}
          onClose={() => setPreviewed(null)}
          onDone={reset}
        />
      )}
    </>
  );
};
