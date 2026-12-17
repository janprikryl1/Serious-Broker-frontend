import { FC, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { TitleHeader } from "../../../components/about/TitleHeader.tsx";
import { Button, ButtonColor } from "../../../components/reusable/Button.tsx";
import { SpinnerLoader } from "../../../components/reusable/SpinnerLoader.tsx";
import { AcceptNewTerms } from "../../../components/trading/AcceptNewTerms.tsx";
import { ConnectionWizard } from "../../../components/trading/ConnectionWizard.tsx";
import { DisconnectButton } from "../../../components/trading/DisconnectButton.tsx";
import { TradingBadge } from "../../../components/trading/TradingBadge.tsx";
import { TradingBalances } from "../../../components/trading/TradingBalances.tsx";
import { TradingCard } from "../../../components/trading/TradingCard.tsx";
import { TradingLimits } from "../../../components/trading/TradingLimits.tsx";
import { TradingNotice } from "../../../components/trading/TradingNotice.tsx";
import { TradingUnavailable } from "../../../components/trading/TradingUnavailable.tsx";
import { routes } from "../../../utils/constants";
import { useTradingConnection, useTradingSettings, useTradingStatus, useTradingStrategies } from "../../../utils/hooks/queries/useTrading.ts";
import { connectionLook, connectionReasonText } from "../../../utils/trading/texts.ts";
import { formatDateTime } from "../../../utils/trading/format.ts";

export const RevolutXConnection: FC = () => {
  const { t, i18n } = useTranslation();
  const { data: status, isLoading, isError } = useTradingStatus(true);
  const isAvailable = !!status;
  const { data, isError: isConnectionError } = useTradingConnection(isAvailable);
  const { data: settings } = useTradingSettings(isAvailable);
  const [isReplacing, setIsReplacing] = useState(false);
  const { data: strategies } = useTradingStrategies(isAvailable);
  const navigate = useNavigate();

  // A disconnected account has no key and looks the same as one that never connected.
  const connection = data?.connection && data.connection.status !== "disconnected" ? data.connection : null;
  const showWizard = !connection || connection.status === "error" || isReplacing;

  return (
    <>
      <TitleHeader title={t("Revolut X connection")} text={t("It takes a few minutes and you do it only once.")} />
      <div className="container tw-pb-12">
        {isLoading && <SpinnerLoader />}
        {!isLoading && !isAvailable && (
          <>
            {isError && <TradingNotice tone="bad">{t("The state of trading could not be loaded. Reload the page.")}</TradingNotice>}
            <TradingUnavailable />
          </>
        )}
        {isConnectionError && <TradingNotice tone="bad">{t("The connection could not be loaded. Reload the page.")}</TradingNotice>}

        {status && data && (
          <>
            {connection && (
              <TradingCard title={t("Connection")} action={<TradingBadge {...connectionLook(connection.status)} />}>
                {connection.status === "pending" && (
                  <p>
                    {t("We are verifying the key with Revolut X. The page refreshes by itself.")}
                    {!status.worker_alive && ` ${t("Trading is not running right now, so verification has to wait.")}`}
                  </p>
                )}
                {connection.status === "disconnecting" && <p>{t("We are cancelling open orders and then we delete the API key.")}</p>}
                {connection.status === "error" && <p className="tw-text-red">{connectionReasonText(t, connection.status_reason)}</p>}
                <dl className="tw-mb-4 tw-grid tw-grid-cols-[auto_1fr] tw-gap-x-4 tw-gap-y-1 [&_dd]:tw-mb-0 [&_dt]:tw-font-normal [&_dt]:tw-text-stone-400">
                  {connection.api_key_last4 && (
                    <>
                      <dt>{t("API key")}</dt>
                      <dd>…{connection.api_key_last4}</dd>
                    </>
                  )}
                  {connection.verified_at_utc && (
                    <>
                      <dt>{t("Verified on")}</dt>
                      <dd>{formatDateTime(connection.verified_at_utc, i18n.language)}</dd>
                    </>
                  )}
                </dl>
                {connection.status !== "disconnecting" && (
                  <div className="tw-flex tw-flex-wrap tw-gap-3">
                    {connection.status === "verified" && <Button type="link" to={routes.profile.autoTrading}>{t("Automatic trading")}</Button>}
                    {connection.status !== "error" && (
                      <Button color={ButtonColor.gray1} fontColor="var(--white-color)" onClick={() => setIsReplacing((prev) => !prev)}>
                        {isReplacing ? t("Keep the current key") : t("Change the API key")}
                      </Button>
                    )}
                    <DisconnectButton />
                  </div>
                )}
              </TradingCard>
            )}

            {connection && connection.consent_version !== status.consent_version && !showWizard && <AcceptNewTerms />}

            {showWizard && <ConnectionWizard consentVersion={status.consent_version} onConnected={() => setIsReplacing(false)} />}

            {connection?.status === "verified" && (
              <TradingCard title={t("Balances on Revolut X")}>
                <TradingBalances
                  balances={data.balances}
                  updatedAt={data.balances_updated_at_utc}
                  strategies={strategies ?? []}
                  // The form lives on the trading page; the chosen coin travels there with the navigation.
                  onTrade={(side, asset) => navigate(routes.profile.autoTrading, { state: { tradeCoin: { side, asset } } })}
                />
              </TradingCard>
            )}
            {connection && settings && (
              <TradingCard title={t("Limits")}><TradingLimits settings={settings} /></TradingCard>
            )}
            <p className="tw-text-sm"><Link to={routes.tradingTerms} className="tw-underline">{t("Terms of use")}</Link></p>
          </>
        )}
      </div>
    </>
  );
};
