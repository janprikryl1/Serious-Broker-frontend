import { FC } from "react";
import { useTranslation } from "react-i18next";
import { TradingCard } from "./TradingCard.tsx";
import { StopAllButton } from "./StopAllButton.tsx";
import { DisconnectButton } from "./DisconnectButton.tsx";

/** Stopping and disconnecting work even when the service is switched off. */
export const TradingUnavailable: FC = () => {
  const { t } = useTranslation();
  return (
    <TradingCard title={t("Automatic trading is not available")}>
      <p>{t("The service is switched off or not open for your account yet. If you have used it before, you can still stop all trades and disconnect your account here.")}</p>
      <div className="tw-flex tw-flex-wrap tw-gap-3">
        <StopAllButton />
        <DisconnectButton />
      </div>
    </TradingCard>
  );
};
