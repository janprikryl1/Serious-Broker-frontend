import { FC, useState } from "react";
import { Form, Modal } from "react-bootstrap";
import { useTranslation } from "react-i18next";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, ButtonColor } from "../reusable/Button.tsx";
import { SpinnerLoader } from "../reusable/SpinnerLoader.tsx";
import { showToast } from "../toast/toastHelper.tsx";
import { getTradingError } from "../../utils/api/tradingService.ts";
import { TRADING_QUERY_KEY } from "../../utils/hooks/queries/useTrading.ts";
import { ORDER_MODES, directionLabel, errorText, problemText, reasonText, scheduleText } from "../../utils/trading/texts.ts";
import { formatDateTime, formatEur, formatPercent } from "../../utils/trading/format.ts";
import type { TradingOrderMode, TradingPreview, TradingStrategy } from "../../utils/types/trading.ts";

type Props = {
  onClose: () => void;
  onDone: () => void;
  title: string;
  schedule: Pick<TradingStrategy, "frequency" | "day_of_period" | "hour">;
  hasSellLight: boolean;
  loadPreview: () => Promise<TradingPreview>;
  /** What is chosen when the modal opens: the strategy's current mode, or the default for a new one. */
  orderMode?: TradingOrderMode;
  /** For another change than switching trading on: the button and the message after it. */
  confirmText?: string;
  doneText?: string;
  /** Switches trading on for exactly the composition shown here. */
  activate: (compositionHash: string, orderMode: TradingOrderMode) => Promise<unknown>;
};

/** What will and will not be traded. Every way of switching trading on goes through here. */
export const TradingPreviewModal: FC<Props> = ({
  onClose,
  onDone,
  title,
  schedule,
  hasSellLight,
  loadPreview,
  orderMode: initialOrderMode = "maker_taker",
  confirmText,
  doneText,
  activate,
}) => {
  const { t, i18n } = useTranslation();
  const language = i18n.language;
  const queryClient = useQueryClient();
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [orderMode, setOrderMode] = useState<TradingOrderMode>(initialOrderMode);

  // Mounted anew for every opening and never cached: the summary must be current.
  const { data: preview, error, isFetching, refetch } = useQuery({
    queryKey: ["trading-preview"],
    queryFn: loadPreview,
    gcTime: 0,
    staleTime: 0,
    retry: false,
  });

  const confirm = async () => {
    if (!preview) return;
    setIsSending(true);
    setSendError(null);
    try {
      await activate(preview.composition_hash, orderMode);
      showToast.success(doneText ? doneText : isOnceSell ? t("The sale will start within a minute.") : schedule.frequency === "once" ? t("The purchase will start within a minute.") : t("Automatic trading is on."));
      onDone();
    } catch (e) {
      const tradingError = getTradingError(e);
      setSendError(errorText(t, tradingError));
      if (tradingError?.error === "composition_changed") await refetch();
    } finally {
      setIsSending(false);
      await queryClient.invalidateQueries({ queryKey: TRADING_QUERY_KEY });
    }
  };

  // A plan in another currency cannot be traded, so amounts in EUR would mean nothing.
  const isSell = preview?.side === "sell";
  const isOnce = schedule.frequency === "once";
  // A one-time sell is given in quantities, everything else in EUR.
  const isOnceSell = isSell && isOnce;
  const isEur = preview?.currency === "EUR" && !isOnceSell;

  return (
    <Modal show onHide={onClose} centered size="lg" scrollable contentClassName="custom-modal" backdropClassName="custom-backdrop">
      <Modal.Header closeButton closeVariant="white" className="tw-border-0">
        <Modal.Title className="tw-text-lg sm:tw-text-xl">{title}</Modal.Title>
      </Modal.Header>
      <Modal.Body className="tw-text-sm sm:tw-text-base">
        {isFetching && !preview && <SpinnerLoader />}
        {error && <p className="tw-text-red">{errorText(t, getTradingError(error))}</p>}
        {preview && (
          <>
            <dl className="tw-mb-4 tw-grid tw-grid-cols-[auto_1fr] tw-gap-x-4 tw-gap-y-1">
              <dt className="tw-font-normal tw-text-stone-400">{t("Direction")}</dt>
              <dd className="tw-mb-0">{t(directionLabel({ side: preview.side, sell_traffic_light_id: hasSellLight ? 1 : null }))}</dd>
              <dt className="tw-font-normal tw-text-stone-400">{t("When")}</dt>
              <dd className="tw-mb-0">{scheduleText(t, schedule)}</dd>
              {!isOnce && preview.next_slot_utc && (
                <>
                  <dt className="tw-font-normal tw-text-stone-400">{t("First time")}</dt>
                  <dd className="tw-mb-0">{formatDateTime(preview.next_slot_utc, language)}</dd>
                </>
              )}
              {isEur && (
                <>
                  <dt className="tw-font-normal tw-text-stone-400">{t("Will be traded")}</dt>
                  <dd className="tw-mb-0">
                    {t("{{used}} of {{total}}", {
                      used: formatEur(preview.used_amount_eur, language),
                      total: formatEur(preview.amount_eur, language),
                    })}
                  </dd>
                </>
              )}
            </dl>

            <fieldset className="tw-mb-4">
              <legend className="tw-mb-2 tw-text-sm tw-text-stone-400 sm:tw-text-base">{t("Orders")}</legend>
              {ORDER_MODES.map((mode) => (
                <Form.Check
                  key={mode.value}
                  type="radio"
                  id={`order-mode-${mode.value}`}
                  name="order-mode"
                  className="tw-mb-2"
                  checked={orderMode === mode.value}
                  onChange={() => setOrderMode(mode.value)}
                  label={(
                    <>
                      <strong>{t(mode.label)}</strong>
                      <span className="tw-block tw-text-stone-300">{t(mode.description)}</span>
                    </>
                  )}
                />
              ))}
            </fieldset>

            <ul className="tw-m-0 tw-mb-4 tw-list-none tw-p-0">
              {preview.coins.map((coin) => (
                <li key={coin.asset_label} className="tw-flex tw-flex-wrap tw-justify-between tw-gap-x-4 tw-border-0 tw-border-b tw-border-solid tw-border-stone-600 tw-py-2">
                  <span className={coin.tradable ? "" : "tw-text-stone-400"}>
                    <strong>{coin.asset_label}</strong>{" "}
                    {isOnceSell ? t("sell {{quantity}}", { quantity: coin.sell_base }) : formatPercent(coin.allocation ?? 0, language)}
                  </span>
                  {coin.tradable ? (
                    isOnceSell
                      ? <span className="tw-text-stone-300">{t("{{quantity}} available", { quantity: coin.available_base })}</span>
                      : isEur && <span>{formatEur(coin.amount_eur ?? 0, language)}</span>
                  ) : (
                    <span className="tw-text-red">
                      {t("Will not be traded")}: {reasonText(t, coin.reason)}
                      {coin.reason === "below_minimum" && coin.min_amount_eur != null && ` (${formatEur(coin.min_amount_eur, language)})`}
                    </span>
                  )}
                </li>
              ))}
            </ul>

            {!isSell && preview.used_share < 0.999999 && preview.used_share > 0 && (
              <p>{t("The share of coins that cannot be traded stays on your account as EUR.")}</p>
            )}
            {preview.problems.map((problem) => (
              <p key={problem} className="tw-mb-2 tw-text-red">{problemText(t, problem)}</p>
            ))}
            {isOnceSell && preview.warnings.map((warning) => (
              <p key={warning} className="tw-mb-2 tw-text-secondary">{problemText(t, warning)}</p>
            ))}
            {isSell && (
              <p>{t("The coins are sold from your Revolut X account, wherever they came from. If there is less on the account at the moment of the sale, everything available is sold.")}</p>
            )}
            {isEur && preview.warnings.map((warning) => (
              <p key={warning} className="tw-mb-2 tw-text-secondary">
                {problemText(t, warning)}
                {warning === "above_order_limit" && ` (${formatEur(preview.max_order_eur, language)})`}
                {warning === "above_daily_limit" && ` (${formatEur(preview.max_daily_eur, language)})`}
              </p>
            ))}
            {hasSellLight && (
              <p>{t("The sell traffic light sells at most what this strategy itself bought. It never touches your other coins.")}</p>
            )}
            <p className="tw-mb-0 tw-text-stone-300">
              {t("These are real orders on your Revolut X account. The final price may differ and Revolut X charges its fees.")}
            </p>
          </>
        )}
        {sendError && <p role="alert" className="tw-mb-0 tw-mt-3 tw-text-red">{sendError}</p>}
      </Modal.Body>
      <Modal.Footer className="tw-border-0">
        <Button color={ButtonColor.gray1} fontColor="var(--white-color)" onClick={onClose}>{t("Cancel")}</Button>
        <Button onClick={confirm} disabled={!preview || isFetching || isSending || preview.problems.length > 0}>
          {confirmText ? confirmText : isOnceSell ? t("Sell with real money") : isOnce ? t("Buy with real money") : t("Switch on automatic trading")}
        </Button>
      </Modal.Footer>
    </Modal>
  );
};
