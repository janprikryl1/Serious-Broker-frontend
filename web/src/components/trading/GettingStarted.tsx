import { FC, ReactNode } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Button } from "../reusable/Button.tsx";
import { TradingBadge } from "./TradingBadge.tsx";
import { TradingCard } from "./TradingCard.tsx";
import { routes } from "../../utils/constants";
import { connectionLook } from "../../utils/trading/texts.ts";
import type { TradingConnectionStatus } from "../../utils/types/trading.ts";

const Step: FC<{ number: number; title: string; children: ReactNode }> = ({ number, title, children }) => (
  <li className="tw-flex tw-gap-4">
    <span className="tw-text-lg tw-font-bold tw-text-secondary" aria-hidden="true">{number}.</span>
    <div className="tw-flex tw-flex-col tw-items-start tw-gap-2">
      <strong>{title}</strong>
      {children}
    </div>
  </li>
);

/** The way from nothing to the first trade. */
export const GettingStarted: FC<{ connectionStatus: TradingConnectionStatus }> = ({ connectionStatus }) => {
  const { t } = useTranslation();
  const isConnected = connectionStatus === "verified" || connectionStatus === "pending";

  return (
    <TradingCard title={t("How to start")}>
      <ol className="tw-m-0 tw-flex tw-list-none tw-flex-col tw-gap-5 tw-p-0">
        <Step number={1} title={t("Connect Revolut X")}>
          {isConnected ? <TradingBadge {...connectionLook(connectionStatus)} /> : (
            <>
              <p className="tw-mb-0">
                {t("You download our public key file, upload it to Revolut X and insert the API key that you get there. The page guides you step by step.")}
              </p>
              <Button type="link" to={routes.profile.revolutX}>{t("Connect Revolut X")}</Button>
            </>
          )}
        </Step>
        <Step number={2} title={t("Choose what to trade")}>
          <p className="tw-mb-0">
            {t("Tick “Trade automatically” at one of your investment plans, or fill in the form New strategy on this page.")}{" "}
            <Link to={routes.profile.myInvestmentPlans} className="tw-underline">{t("My Investment Plans")}</Link>
          </p>
        </Step>
        <Step number={3} title={t("Check the summary and switch trading on")}>
          <p className="tw-mb-0">{t("The summary shows what will be bought and when. Nothing is traded until you confirm it.")}</p>
        </Step>
      </ol>
    </TradingCard>
  );
};
