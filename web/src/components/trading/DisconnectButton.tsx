import { FC, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { Button, ButtonColor } from "../reusable/Button.tsx";
import { showToast } from "../toast/toastHelper.tsx";
import { deleteTradingConnection, getTradingError } from "../../utils/api/tradingService.ts";
import { TRADING_QUERY_KEY } from "../../utils/hooks/queries/useTrading.ts";
import { errorText } from "../../utils/trading/texts.ts";
import { CustomSwal } from "../../utils/functions/customSwal.ts";

export const DisconnectButton: FC = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [isSending, setIsSending] = useState(false);

  const disconnect = async () => {
    const answer = await CustomSwal.fire({
      icon: "warning",
      title: t("Disconnect Revolut X?"),
      text: t("All strategies will be stopped for good, open orders cancelled and your API key deleted. The history stays."),
      showCancelButton: true,
      confirmButtonText: t("Disconnect"),
      cancelButtonText: t("Cancel"),
    });
    if (!answer.isConfirmed) return;

    setIsSending(true);
    try {
      const result = await deleteTradingConnection();
      if (result.check_orders_manually) {
        showToast.error(t("The account is disconnected, but some orders may still be open. Check and cancel them in Revolut X."));
      } else {
        showToast.success(t("The account is disconnected. We recommend revoking the API key in Revolut X too."));
      }
    } catch (error) {
      showToast.error(errorText(t, getTradingError(error)));
    } finally {
      setIsSending(false);
      await queryClient.invalidateQueries({ queryKey: TRADING_QUERY_KEY });
    }
  };

  return (
    <Button color={ButtonColor.gray1} fontColor="var(--white-color)" onClick={disconnect} disabled={isSending}>
      {t("Disconnect")}
    </Button>
  );
};
