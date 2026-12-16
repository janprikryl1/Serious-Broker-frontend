import { FC, FormEvent, useState } from "react";
import { Form } from "react-bootstrap";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { FiTrash2 } from "react-icons/fi";
import { Button, ButtonColor } from "../reusable/Button.tsx";
import { GlassCard } from "../reusable/GlassCard.tsx";
import { TradingPreviewModal } from "./TradingPreviewModal.tsx";
import { TrafficLightsSection } from "../trafficLight/TrafficLightsSection.tsx";
import { routes } from "../../utils/constants";
import { TrafficLightReference } from "../../utils/enums/TrafficLight.ts";
import { getTrafficLights } from "../../utils/api/trafficLightsService.ts";
import { createStrategyFromForm, previewForm } from "../../utils/api/tradingService.ts";
import { useTradingPairs } from "../../utils/hooks/queries/useTrading.ts";
import { formatEur } from "../../utils/trading/format.ts";
import type { TradingFormStrategy, TradingFrequency } from "../../utils/types/trading.ts";

type CoinRow = { asset_label: string; percent: string };

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const MONTH_DAYS = Array.from({ length: 28 }, (_, i) => i + 1);

const EMPTY = {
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

/** The simple way: coins, amount and schedule without an investment plan. Nothing is preselected. */
export const NewStrategyForm: FC = () => {
  const { t, i18n } = useTranslation();
  const { data: pairs } = useTradingPairs(true);
  const { data: lights = [] } = useQuery({
    queryKey: ["traffic-lights"],
    queryFn: async () => (await getTrafficLights()).data,
    staleTime: 0,
  });

  const [coins, setCoins] = useState<CoinRow[]>([]);
  const [form, setForm] = useState(EMPTY);
  const [previewed, setPreviewed] = useState<TradingFormStrategy | null>(null);
  const { name, amount, frequency, day, hour, buyLight, sellLight } = form;
  const change = (values: Partial<typeof EMPTY>) => setForm((prev) => ({ ...prev, ...values }));

  const isPeriodic = frequency !== "" && frequency !== "once";
  const needsDay = frequency === "week" || frequency === "month";
  const percentSum = coins.reduce((sum, coin) => sum + (Number(coin.percent) || 0), 0);
  const isWholeSum = Math.abs(percentSum - 100) < 0.01;
  const pairOf = (label: string) => pairs?.find((pair) => pair.asset_label === label);
  const needsAth = isPeriodic && lights.some((light) =>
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
    && (!needsDay || day !== "");

  const removeCoin = (label: string) => setCoins((prev) => {
    const rest = prev.filter((coin) => coin.asset_label !== label);
    return rest.length > 0 ? spreadEvenly(rest) : rest;
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!isComplete) return;
    setPreviewed({
      name: name.trim(),
      coins: coins.map((coin) => ({ asset_label: coin.asset_label, allocation: Number(coin.percent) })),
      amount_eur: Number(amount),
      frequency,
      day_of_period: needsDay ? toNumber(day) : null,
      hour: isPeriodic ? toNumber(hour) : null,
      buy_traffic_light_id: isPeriodic ? toNumber(buyLight) : null,
      sell_traffic_light_id: isPeriodic ? toNumber(sellLight) : null,
    });
  };

  const reset = () => {
    setPreviewed(null);
    setCoins([]);
    setForm(EMPTY);
  };

  if (pairs?.length === 0) {
    return <p className="tw-mb-0">{t("The list of coins has not been loaded from the exchange yet. Try again later.")}</p>;
  }

  return (
    <>
      <form onSubmit={submit} className="tw-flex tw-flex-col tw-gap-8">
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

        <hr className="tw-my-0 tw-text-secondary" />

        <div className="tw-grid tw-grid-cols-1 tw-gap-10 xl:tw-grid-cols-2">
          <div className="tw-flex tw-flex-col tw-gap-6">
            <h6 className="tw-mb-0 tw-pb-0 tw-text-sm sm:tw-text-base lg:tw-text-lg">{t("How often")}</h6>
            <Form.Select
              id="strategy-frequency"
              aria-label={t("How often")}
              className="select-box-outline tw-w-full sm:tw-w-64 tw-text-sm sm:tw-text-base"
              value={frequency}
              onChange={(e) => change({ frequency: e.target.value as TradingFrequency | "", day: "" })}
            >
              <option value="">{t("Choose")}</option>
              <option value="once">{t("Once, right away")}</option>
              <option value="day">{t("Every day")}</option>
              <option value="week">{t("Every week")}</option>
              <option value="month">{t("Every month")}</option>
            </Form.Select>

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
                <label htmlFor="strategy-hour" className="gray-3-color-text tw-text-sm sm:tw-text-base">{t("Hour (Prague time)")}</label>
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

          <div className="tw-flex tw-flex-col tw-gap-6">
            <h6 className="tw-mb-0 tw-pb-0 tw-text-sm sm:tw-text-base lg:tw-text-lg">{t("Amount for each purchase (EUR)")}</h6>
            <div className="tw-flex tw-items-center tw-gap-3">
              <input
                id="strategy-amount"
                type="number"
                min={0.01}
                max={1000000}
                step="0.01"
                inputMode="decimal"
                aria-label={t("Amount for each purchase (EUR)")}
                className="outline-input tw-w-full sm:tw-w-[170px] tw-text-sm sm:tw-text-base"
                value={amount}
                onChange={(e) => change({ amount: e.target.value })}
              />
              <span className="fw-bold tw-text-sm sm:tw-text-base">EUR</span>
            </div>
            {tooSmall.length > 0 && (
              <p className="tw-mb-0 tw-text-sm tw-text-red">
                {t("The amount is too small to meet the exchange minimum after rounding")}: {tooSmall.map((coin) => coin.asset_label).join(", ")}
              </p>
            )}
          </div>
        </div>

        {isPeriodic && (
          <>
            <hr className="tw-my-0 tw-text-secondary" />
            <div className="tw-flex tw-flex-col tw-gap-3">
              <TrafficLightsSection
                selectedBuyId={toNumber(buyLight)}
                selectedSellId={toNumber(sellLight)}
                onSelectBuy={(id) => change({ buyLight: id === null ? "" : String(id) })}
                onSelectSell={(id) => change({ sellLight: id === null ? "" : String(id) })}
              />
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

        <div className="tw-flex tw-flex-wrap tw-justify-center tw-gap-3">
          <Button type="submit" disabled={!isComplete} className="tw-px-10 tw-text-sm sm:tw-text-base">{t("Show the summary")}</Button>
          <Button color={ButtonColor.gray1} fontColor="var(--white-color)" onClick={reset} className="tw-text-sm sm:tw-text-base">{t("Clear")}</Button>
        </div>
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
