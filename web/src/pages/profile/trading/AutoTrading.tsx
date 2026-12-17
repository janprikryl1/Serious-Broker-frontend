import { FC, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { TitleHeader } from "../../../components/about/TitleHeader.tsx";
import { SpinnerLoader } from "../../../components/reusable/SpinnerLoader.tsx";
import { GettingStarted } from "../../../components/trading/GettingStarted.tsx";
import { NewStrategyForm, type StrategyPrefill } from "../../../components/trading/NewStrategyForm.tsx";
import { StopAllButton } from "../../../components/trading/StopAllButton.tsx";
import { StrategyList } from "../../../components/trading/StrategyList.tsx";
import { TradingBalances } from "../../../components/trading/TradingBalances.tsx";
import { TradingCard } from "../../../components/trading/TradingCard.tsx";
import { TradingHistoryList } from "../../../components/trading/TradingHistoryList.tsx";
import { TradingNotice } from "../../../components/trading/TradingNotice.tsx";
import { TradingServiceState } from "../../../components/trading/TradingServiceState.tsx";
import { TradingUnavailable } from "../../../components/trading/TradingUnavailable.tsx";
import {
  useTradingConnection,
  useTradingSettings,
  useTradingStatus,
  useTradingStrategies,
} from "../../../utils/hooks/queries/useTrading.ts";

export const AutoTrading: FC = () => {
  const { t } = useTranslation();
  const { data: status, isLoading, isError } = useTradingStatus(true);
  const isAvailable = !!status;
  const { data: connection } = useTradingConnection(isAvailable);
  const { data: settings } = useTradingSettings(isAvailable);
  const { data: strategies, isError: isStrategiesError } = useTradingStrategies(isAvailable);
  const connectionStatus = connection?.connection?.status;
  const isConnected = connectionStatus === "verified" || connectionStatus === "pending";
  const hasStrategies = !!strategies?.length;
  const isNew = connection !== undefined && strategies !== undefined && !connection.connection && !hasStrategies;
  // A coin chosen in the balances: the form opens with it. `key` lets the same coin be chosen again.
  const [prefill, setPrefill] = useState<StrategyPrefill | null>(null);

  // A coin chosen on the connection page. Cleared from history, so a reload does not choose it again.
  const location = useLocation();
  const navigate = useNavigate();
  const tradeCoin = (location.state as { tradeCoin?: Omit<StrategyPrefill, "key"> } | null)?.tradeCoin;
  useEffect(() => {
    if (!tradeCoin || !isConnected) return;
    setPrefill({ ...tradeCoin, key: Date.now() });
    navigate(location.pathname, { replace: true, state: null });
  }, [tradeCoin, isConnected, navigate, location.pathname]);

  return (
    <>
      <TitleHeader title={t("Automatic trading")} text={t("Your strategies are carried out by themselves on your Revolut X account.")} />
      <div className="container tw-pb-12">
        {isLoading && <SpinnerLoader />}
        {!isLoading && !isAvailable && (
          <>
            {isError && <TradingNotice tone="bad">{t("The state of trading could not be loaded. Reload the page.")}</TradingNotice>}
            <TradingUnavailable />
          </>
        )}
        {status && (
          <>
            <TradingCard title={t("We are preparing more options")}>
              <p className="tw-mb-0">
                {t("For example, we are working on purchases through Revolut Ramp. This version shows how the connection with the exchange will work.")}
              </p>
            </TradingCard>

            {/* The state and the stop button side by side; the button stays even when trading does not run. */}
            {(!isNew || connection) && (
              <div className="tw-mb-6 tw-flex tw-flex-col tw-gap-3 sm:tw-flex-row sm:tw-items-stretch">
                {connection && (
                  <div className="tw-flex tw-flex-1 tw-flex-col [&>*:last-child]:tw-mb-0 [&>*:only-child]:tw-flex-1">
                    <TradingServiceState status={status} settings={settings} connection={connection.connection} />
                  </div>
                )}
                {!isNew && <div className="tw-flex tw-shrink-0"><StopAllButton /></div>}
              </div>
            )}
            {connection && strategies && (!isConnected || !hasStrategies) && (
              <GettingStarted connectionStatus={connectionStatus ?? "disconnected"} />
            )}

            {(hasStrategies || !strategies) && (
              <TradingCard title={t("Strategies")}>
                {strategies && <StrategyList strategies={strategies} />}
                {!strategies && (isStrategiesError ? <p className="tw-text-red">{t("Strategies could not be loaded.")}</p> : <SpinnerLoader />)}
              </TradingCard>
            )}

            {connection && connectionStatus === "verified" && (
              <TradingCard title={t("Balances on Revolut X")}>
                <TradingBalances
                  balances={connection.balances}
                  updatedAt={connection.balances_updated_at_utc}
                  strategies={strategies ?? []}
                  onTrade={isConnected ? (side, asset) => setPrefill({ side, asset, key: Date.now() }) : undefined}
                />
              </TradingCard>
            )}

            {isConnected && (
              <TradingCard title={t("New strategy")}>
                <NewStrategyForm prefill={prefill} />
              </TradingCard>
            )}

            {!isNew && (
              <TradingCard title={t("Trading history")}>
                <TradingHistoryList strategies={strategies ?? []} />
              </TradingCard>
            )}
          </>
        )}
      </div>
    </>
  );
};
