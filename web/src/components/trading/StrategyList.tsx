import { FC, useState } from "react";
import { Collapse, Form } from "react-bootstrap";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { AccordionToggleIcon } from "../reusable/AccordionToggleIcon.tsx";
import { Button, ButtonColor } from "../reusable/Button.tsx";
import { showToast } from "../toast/toastHelper.tsx";
import { TradingBadge } from "./TradingBadge.tsx";
import { TradingPreviewModal } from "./TradingPreviewModal.tsx";
import { CustomSwal } from "../../utils/functions/customSwal.ts";
import {
  confirmStrategy,
  getTradingError,
  pauseStrategy,
  previewForm,
  previewPlan,
  resumeStrategy,
  setOrderMode,
  stopStrategy,
} from "../../utils/api/tradingService.ts";
import { TRADING_QUERY_KEY, useIsTradingRunning } from "../../utils/hooks/queries/useTrading.ts";
import { ORDER_MODES, errorText, orderModeLabel, reasonText, scheduleText, strategyLook } from "../../utils/trading/texts.ts";
import { formatDateTime, formatEur, formatPercent } from "../../utils/trading/format.ts";
import type { TradingOrderMode, TradingStrategy } from "../../utils/types/trading.ts";

const loadPreview = (strategy: TradingStrategy) => strategy.investment_plan_id !== null
  ? previewPlan(strategy.investment_plan_id)
  : previewForm({
    ...strategy,
    frequency: strategy.frequency ?? "once",
    coins: strategy.coins.map((coin) => ({ ...coin, sell_base: coin.sell_base ?? undefined })),
  });

export const StrategyList: FC<{ strategies: TradingStrategy[] }> = ({ strategies }) => {
  const { t, i18n } = useTranslation();
  const language = i18n.language;
  const queryClient = useQueryClient();
  const isRunning = useIsTradingRunning();
  const [activating, setActivating] = useState<TradingStrategy | null>(null);
  const [showInactive, setShowInactive] = useState(false);
  // Finished and stopped strategies never trade again; they are kept for their history.
  const isInactive = (strategy: TradingStrategy) => strategy.status === "finished" || strategy.status === "stopped";
  const active = strategies.filter((strategy) => !isInactive(strategy));
  const inactive = strategies.filter(isInactive);

  const run = async (action: () => Promise<unknown>) => {
    try {
      await action();
    } catch (error) {
      showToast.error(errorText(t, getTradingError(error)));
    } finally {
      await queryClient.invalidateQueries({ queryKey: TRADING_QUERY_KEY });
    }
  };

  const changeOrderMode = (strategy: TradingStrategy, orderMode: TradingOrderMode) => run(async () => {
    await setOrderMode(strategy.id, orderMode);
    showToast.success(t("The order type is changed. It applies from the next trade."));
  });

  const stop = async (strategy: TradingStrategy) => {
    const answer = await CustomSwal.fire({
      icon: "question",
      title: t("Stop this strategy for good?"),
      text: t("Open orders will be cancelled. What has been bought stays on your account and the history stays here."),
      showCancelButton: true,
      confirmButtonText: t("Stop trading"),
      cancelButtonText: t("Cancel"),
    });
    if (answer.isConfirmed) await run(() => stopStrategy(strategy.id));
  };

  const renderList = (items: TradingStrategy[]) => (
      <ul className="tw-m-0 tw-flex tw-list-none tw-flex-col tw-gap-4 tw-p-0">
        {items.map((strategy) => (
          <li key={strategy.id} className="tw-rounded-xl tw-border tw-border-solid tw-border-stone-600 tw-p-4">
            <div className="tw-mb-2 tw-flex tw-flex-wrap tw-items-center tw-gap-3">
              <strong className="tw-text-base sm:tw-text-lg">{strategy.name}</strong>
              <TradingBadge {...strategyLook(strategy.status, isRunning)} />
              {strategy.status !== "active" && strategy.status_reason && (
                <span className="tw-text-stone-300">{reasonText(t, strategy.status_reason)}</span>
              )}
            </div>
            <dl className="tw-mb-3 tw-grid tw-grid-cols-[auto_1fr] tw-gap-x-4 tw-gap-y-1 [&_dd]:tw-mb-0 [&_dt]:tw-font-normal [&_dt]:tw-text-stone-400">
              <dt>{t("Amount")}</dt>
              <dd>
                {strategy.side === "sell"
                  ? `${t("One-time sale")}, ${scheduleText(t, strategy)}`
                  : `${formatEur(strategy.amount_eur, language)}, ${scheduleText(t, strategy)}`}
              </dd>
              {isRunning && strategy.next_slot_utc && (
                <>
                  <dt>{t("Next time")}</dt>
                  <dd>{formatDateTime(strategy.next_slot_utc, language)}</dd>
                </>
              )}
              <dt>{t("Orders")}</dt>
              <dd>
                {strategy.status === "stopped" || strategy.status === "finished" ? (
                  orderModeLabel(t, strategy.order_mode)
                ) : (
                  <Form.Select
                    aria-label={t("Orders")}
                    className="select-box-outline tw-w-full !tw-pr-10 sm:tw-w-auto"
                    value={strategy.order_mode}
                    onChange={(e) => changeOrderMode(strategy, e.target.value as TradingOrderMode)}
                  >
                    {ORDER_MODES.map((mode) => <option key={mode.value} value={mode.value}>{t(mode.label)}</option>)}
                  </Form.Select>
                )}
              </dd>
              <dt>{t("Coins")}</dt>
              <dd>
                {strategy.coins.map((coin) => strategy.side === "sell"
                  ? `${coin.asset_label} ${coin.sell_base ?? ""}`
                  : `${coin.asset_label} ${formatPercent(coin.allocation, language)}`).join(", ")}
              </dd>
              <dt>{t("Bought")}</dt>
              <dd>{formatEur(strategy.bought_eur, language)}</dd>
              {strategy.sold_eur > 0 && (
                <>
                  <dt>{t("Sold")}</dt>
                  <dd>{formatEur(strategy.sold_eur, language)}</dd>
                </>
              )}
            </dl>
            {strategy.status !== "stopped" && strategy.status !== "finished" && (
              <div className="tw-flex tw-flex-wrap tw-gap-3">
                {strategy.status === "active" && strategy.frequency !== "once" && (
                  <Button color={ButtonColor.gray1} fontColor="var(--white-color)" onClick={() => run(() => pauseStrategy(strategy.id))}>{t("Pause")}</Button>
                )}
                {strategy.status === "paused" && <Button onClick={() => setActivating(strategy)}>{t("Resume")}</Button>}
                {strategy.status === "needs_confirmation" && <Button onClick={() => setActivating(strategy)}>{t("Check and confirm")}</Button>}
                <Button color={ButtonColor.gray1} fontColor="var(--white-color)" onClick={() => stop(strategy)}>{t("Stop trading")}</Button>
              </div>
            )}
          </li>
        ))}
      </ul>
  );

  return (
    <>
      {active.length > 0 ? (
        <>
          <h5 className="tw-mb-3 tw-text-sm tw-font-normal tw-text-stone-400 sm:tw-text-base">{t("Active")} ({active.length})</h5>
          {renderList(active)}
        </>
      ) : (
        <p className="tw-mb-0 tw-text-stone-300">{t("No strategy is active.")}</p>
      )}
      {inactive.length > 0 && (
        <div className="tw-mt-6">
          <button
            type="button"
            aria-expanded={showInactive}
            onClick={() => setShowInactive((open) => !open)}
            className="tw-flex tw-w-full tw-items-center tw-justify-between tw-rounded-xl tw-border tw-border-solid tw-border-stone-600 tw-bg-transparent tw-px-4 tw-py-3 tw-text-white tw-transition-colors hover:tw-bg-[var(--tertiary-color)]"
          >
            <span>{t("Inactive")} ({inactive.length})</span>
            <AccordionToggleIcon isOpen={showInactive} size={22} />
          </button>
          <Collapse in={showInactive}>
            <div><div className="tw-pt-4">{renderList(inactive)}</div></div>
          </Collapse>
        </div>
      )}
      {activating && (
        <TradingPreviewModal
          title={activating.name}
          schedule={activating}
          hasSellLight={activating.sell_traffic_light_id !== null}
          loadPreview={() => loadPreview(activating)}
          orderMode={activating.order_mode}
          activate={(hash, orderMode) => activating.status === "needs_confirmation"
            ? confirmStrategy(activating.id, hash, orderMode)
            : resumeStrategy(activating.id, orderMode)}
          onClose={() => setActivating(null)}
          onDone={() => setActivating(null)}
        />
      )}
    </>
  );
};
