import { FC, FormEvent, useState } from "react";
import { Form } from "react-bootstrap";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "../reusable/Button.tsx";
import { showToast } from "../toast/toastHelper.tsx";
import { getTradingError, saveTradingSettings } from "../../utils/api/tradingService.ts";
import { TRADING_QUERY_KEY } from "../../utils/hooks/queries/useTrading.ts";
import { errorText } from "../../utils/trading/texts.ts";
import type { TradingSettings } from "../../utils/types/trading.ts";

const isLimit = (value: string) => Number(value) >= 1 && Number(value) <= 1_000_000;

export const TradingLimits: FC<{ settings: TradingSettings }> = ({ settings }) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [maxOrder, setMaxOrder] = useState(String(settings.max_order_eur));
  const [maxDaily, setMaxDaily] = useState(String(settings.max_daily_eur));
  const [buyWithLess, setBuyWithLess] = useState(settings.buy_with_less);
  const [isSending, setIsSending] = useState(false);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setIsSending(true);
    try {
      await saveTradingSettings({
        max_order_eur: Number(maxOrder),
        max_daily_eur: Number(maxDaily),
        buy_with_less: buyWithLess,
      });
      showToast.success(t("Saved"));
    } catch (error) {
      showToast.error(errorText(t, getTradingError(error)));
    } finally {
      setIsSending(false);
      await queryClient.invalidateQueries({ queryKey: TRADING_QUERY_KEY });
    }
  };

  return (
    <form onSubmit={save}>
      <div className="tw-mb-4 tw-grid tw-grid-cols-1 tw-items-end tw-gap-4 sm:tw-grid-cols-2">
        <div>
          <Form.Label htmlFor="max-order" className="tw-mb-2">{t("The most for one trade (EUR)")}</Form.Label>
          <input id="max-order" type="number" min={1} max={1000000} step="0.01" inputMode="decimal" className="outline-input tw-w-full" value={maxOrder} onChange={(e) => setMaxOrder(e.target.value)} />
        </div>
        <div>
          <Form.Label htmlFor="max-daily" className="tw-mb-2">{t("The most for one day, purchases and sales together (EUR)")}</Form.Label>
          <input id="max-daily" type="number" min={1} max={1000000} step="0.01" inputMode="decimal" className="outline-input tw-w-full" value={maxDaily} onChange={(e) => setMaxDaily(e.target.value)} />
        </div>
      </div>
      <Form.Check
        type="switch"
        id="buy-with-less"
        label={t("Buy for less when the whole amount is not on the account")}
        checked={buyWithLess}
        onChange={(e) => setBuyWithLess(e.target.checked)}
        className="tw-mb-4"
      />
      <Button type="submit" disabled={isSending || !isLimit(maxOrder) || !isLimit(maxDaily)}>{t("Save")}</Button>
    </form>
  );
};
