import { FC, FormEvent, useState } from "react";
import { Form } from "react-bootstrap";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { Button, ButtonColor } from "../reusable/Button.tsx";
import { TradingPreviewModal } from "./TradingPreviewModal.tsx";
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
const HOURS = Array.from({ length: 24 }, (_, i) => i);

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
      <form onSubmit={submit} className="tw-flex tw-flex-col tw-gap-5">
        <div>
          <Form.Label htmlFor="strategy-coin" className="tw-mb-2">{t("Coins and their shares")}</Form.Label>
          {coins.map((coin) => (
            <div key={coin.asset_label} className="tw-mb-2 tw-flex tw-items-center tw-gap-3">
              <strong className="tw-w-20 tw-shrink-0">{coin.asset_label}</strong>
              <input
                type="number"
                min={0}
                max={100}
                step="0.01"
                inputMode="decimal"
                aria-label={`${t("Share in %")} ${coin.asset_label}`}
                className="outline-input tw-w-24"
                value={coin.percent}
                onChange={(e) => setCoins((prev) => prev.map((c) => c.asset_label === coin.asset_label ? { ...c, percent: e.target.value } : c))}
              />
              <span>%</span>
              <button
                type="button"
                className="tw-border-0 tw-bg-transparent tw-text-stone-300 tw-underline"
                onClick={() => removeCoin(coin.asset_label)}
              >
                {t("Remove")}
              </button>
            </div>
          ))}
          <Form.Select
            id="strategy-coin"
            className="select-box-outline tw-w-full sm:tw-w-56"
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
          {coins.length > 0 && !isWholeSum && (
            <p className="tw-mb-0 tw-mt-2 tw-text-red">
              {t("The shares must add up to 100 %. Now they are {{sum}} %.", { sum: Math.round(percentSum * 100) / 100 })}
            </p>
          )}
        </div>

        <div className="tw-grid tw-grid-cols-1 tw-gap-5 sm:tw-grid-cols-2">
          <div>
            <Form.Label htmlFor="strategy-amount" className="tw-mb-2">{t("Amount for each purchase (EUR)")}</Form.Label>
            <input
              id="strategy-amount"
              type="number"
              min={0.01}
              max={1000000}
              step="0.01"
              inputMode="decimal"
              className="outline-input tw-w-full"
              value={amount}
              onChange={(e) => change({ amount: e.target.value })}
            />
          </div>
          <div>
            <Form.Label htmlFor="strategy-frequency" className="tw-mb-2">{t("How often")}</Form.Label>
            <Form.Select
              id="strategy-frequency"
              className="select-box-outline tw-w-full"
              value={frequency}
              onChange={(e) => change({ frequency: e.target.value as TradingFrequency | "", day: "" })}
            >
              <option value="">{t("Choose")}</option>
              <option value="once">{t("Once, right away")}</option>
              <option value="day">{t("Every day")}</option>
              <option value="week">{t("Every week")}</option>
              <option value="month">{t("Every month")}</option>
            </Form.Select>
          </div>
          {needsDay && (
            <div>
              <Form.Label htmlFor="strategy-day" className="tw-mb-2">{t("Day")}</Form.Label>
              <Form.Select id="strategy-day" className="select-box-outline tw-w-full" value={day} onChange={(e) => change({ day: e.target.value })}>
                <option value="">{t("Choose")}</option>
                {frequency === "week"
                  ? WEEKDAYS.map((weekday, i) => <option key={weekday} value={i + 1}>{t(weekday)}</option>)
                  : MONTH_DAYS.map((monthDay) => <option key={monthDay} value={monthDay}>{monthDay}.</option>)}
              </Form.Select>
            </div>
          )}
          {isPeriodic && (
            <div>
              <Form.Label htmlFor="strategy-hour" className="tw-mb-2">{t("Hour (Prague time)")}</Form.Label>
              <Form.Select id="strategy-hour" className="select-box-outline tw-w-full" value={hour} onChange={(e) => change({ hour: e.target.value })}>
                <option value="">{t("Choose")}</option>
                {HOURS.map((h) => <option key={h} value={h}>{String(h).padStart(2, "0")}:00</option>)}
              </Form.Select>
            </div>
          )}
        </div>

        {isPeriodic && (
          <div className="tw-grid tw-grid-cols-1 tw-gap-5 sm:tw-grid-cols-2">
            <div>
              <Form.Label htmlFor="strategy-buy-light" className="tw-mb-2">{t("Buy traffic light (optional)")}</Form.Label>
              <Form.Select id="strategy-buy-light" className="select-box-outline tw-w-full" value={buyLight} onChange={(e) => change({ buyLight: e.target.value })}>
                <option value="">{t("No traffic light")}</option>
                {lights.filter((light) => light.type === "buy").map((light) => <option key={light.id} value={light.id}>{light.name}</option>)}
              </Form.Select>
            </div>
            <div>
              <Form.Label htmlFor="strategy-sell-light" className="tw-mb-2">{t("Sell traffic light (optional)")}</Form.Label>
              <Form.Select id="strategy-sell-light" className="select-box-outline tw-w-full" value={sellLight} onChange={(e) => change({ sellLight: e.target.value })}>
                <option value="">{t("No traffic light")}</option>
                {lights.filter((light) => light.type === "sell").map((light) => <option key={light.id} value={light.id}>{light.name}</option>)}
              </Form.Select>
            </div>
            <p className="tw-mb-0 tw-text-stone-300 sm:tw-col-span-2">
              {t("Without a sell traffic light nothing is ever sold.")}{" "}
              <Link to={routes.profile.myTrafficLights} className="tw-underline">{t("My Market Traffic Lights")}</Link>
            </p>
          </div>
        )}

        {withoutAth.length > 0 && (
          <p className="tw-mb-0 tw-text-red">
            {t("These coins have no all-time high and would not be traded with the selected traffic light")}: {withoutAth.map((coin) => coin.asset_label).join(", ")}
          </p>
        )}
        {tooSmall.length > 0 && (
          <p className="tw-mb-0 tw-text-red">
            {t("The amount is too small to meet the exchange minimum after rounding")}: {tooSmall.map((coin) => coin.asset_label).join(", ")}
          </p>
        )}

        <div>
          <Form.Label htmlFor="strategy-name" className="tw-mb-2">{t("Name (optional)")}</Form.Label>
          <input id="strategy-name" type="text" maxLength={255} className="outline-input tw-w-full" value={name} onChange={(e) => change({ name: e.target.value })} />
        </div>

        <div className="tw-flex tw-flex-wrap tw-gap-3">
          <Button type="submit" disabled={!isComplete}>{t("Show the summary")}</Button>
          <Button color={ButtonColor.gray1} fontColor="var(--white-color)" onClick={reset}>{t("Clear")}</Button>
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
