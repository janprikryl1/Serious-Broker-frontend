import { FC, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { FaStop } from "react-icons/fa";
import { Button, ButtonColor } from "../reusable/Button.tsx";
import { showToast } from "../toast/toastHelper.tsx";
import { getTradingError, stopAllTrading } from "../../utils/api/tradingService.ts";
import { TRADING_QUERY_KEY } from "../../utils/hooks/queries/useTrading.ts";
import { errorText } from "../../utils/trading/texts.ts";

/** Acts at once, without a question: it only reduces risk and can be undone. */
export const StopAllButton: FC = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [isSending, setIsSending] = useState(false);

  const stop = async () => {
    setIsSending(true);
    try {
      const result = await stopAllTrading();
      if (result.open_orders === 0) {
        showToast.success(t("Trading is stopped. No order was open."));
      } else if (result.worker_alive) {
        showToast.success(t("Trading is stopped. Open orders are being cancelled, it takes up to 30 seconds."));
      } else {
        showToast.error(t("Trading is stopped, but open orders cannot be cancelled right now. Cancel them in Revolut X."));
      }
    } catch (error) {
      showToast.error(`${t("Trading was not stopped!")} ${errorText(t, getTradingError(error))}`);
    } finally {
      setIsSending(false);
      await queryClient.invalidateQueries({ queryKey: TRADING_QUERY_KEY });
    }
  };

  return (
    <Button color={ButtonColor.red} onClick={stop} disabled={isSending} className="primary tw-w-full sm:tw-h-full sm:tw-w-auto">
      <FaStop className="tw-mr-2" aria-hidden="true" />
      {t("Stop everything")}
    </Button>
  );
};
