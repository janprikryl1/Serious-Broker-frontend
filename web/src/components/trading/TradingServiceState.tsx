import { FC, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "../reusable/Button.tsx";
import { showToast } from "../toast/toastHelper.tsx";
import { TradingNotice } from "./TradingNotice.tsx";
import { getTradingError, saveTradingSettings } from "../../utils/api/tradingService.ts";
import { routes } from "../../utils/constants";
import { TRADING_QUERY_KEY, useIsTradingRunning } from "../../utils/hooks/queries/useTrading.ts";
import { connectionReasonText, errorText } from "../../utils/trading/texts.ts";
import type { TradingConnection, TradingControlStatus, TradingSettings } from "../../utils/types/trading.ts";

type Props = {
  status: TradingControlStatus;
  settings?: TradingSettings;
  connection: TradingConnection | null;
};

/** Everything that currently prevents trades, or one line saying that trading runs. */
export const TradingServiceState: FC<Props> = ({ status, settings, connection }) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const isRunning = useIsTradingRunning();
  const [isSending, setIsSending] = useState(false);

  const resume = async () => {
    setIsSending(true);
    try {
      await saveTradingSettings({ paused: false });
    } catch (error) {
      showToast.error(errorText(t, getTradingError(error)));
    } finally {
      setIsSending(false);
      await queryClient.invalidateQueries({ queryKey: TRADING_QUERY_KEY });
    }
  };

  const isConnected = connection?.status === "verified";
  const isConsentCurrent = connection?.consent_version === status.consent_version;
  const manage = <Link to={routes.profile.revolutX} className="tw-underline">{t("Manage the connection")}</Link>;

  return (
    <>
      {!status.enabled && (
        <TradingNotice tone="bad">
          <span>{t("Trading is switched off by the operator, no new trades are made.")} {status.disabled_reason !== "not_launched" && status.disabled_reason}</span>
        </TradingNotice>
      )}
      {!status.worker_alive && (
        <TradingNotice tone="bad">{t("Trading is not running right now, no new trades are made.")}</TradingNotice>
      )}
      {settings?.paused && (
        <TradingNotice tone="waiting">
          <span>{t("All trading is stopped. Strategies keep their settings and wait.")}</span>
          <Button onClick={resume} disabled={isSending}>{t("Resume trading")}</Button>
        </TradingNotice>
      )}
      {(!connection || connection.status === "disconnected") && (
        <TradingNotice tone="waiting">
          <span>{t("To trade automatically, connect your Revolut X account first.")}</span>
          <Button type="link" to={routes.profile.revolutX}>{t("Connect Revolut X")}</Button>
        </TradingNotice>
      )}
      {connection?.status === "pending" && (
        <TradingNotice tone="waiting"><span>{t("We are verifying the API key. No trades are made until then.")}</span>{manage}</TradingNotice>
      )}
      {connection?.status === "disconnecting" && (
        <TradingNotice tone="waiting">{t("We are cancelling open orders and then we delete the API key.")}</TradingNotice>
      )}
      {connection?.status === "error" && (
        <TradingNotice tone="bad"><span>{connectionReasonText(t, connection.status_reason)}</span>{manage}</TradingNotice>
      )}
      {isConnected && !isConsentCurrent && (
        <TradingNotice tone="bad"><span>{t("The terms of use have changed. New trades are stopped until you accept them.")}</span>{manage}</TradingNotice>
      )}
      {isRunning && (
        <TradingNotice tone="good"><span>{t("Trading is running.")}</span>{manage}</TradingNotice>
      )}
    </>
  );
};
