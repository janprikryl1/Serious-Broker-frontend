import { FC } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "../reusable/Button.tsx";
import { TradingBadge } from "./TradingBadge.tsx";
import { routes } from "../../utils/constants";
import { useTradingConnection, useTradingStatus } from "../../utils/hooks/queries/useTrading.ts";
import { connectionLook } from "../../utils/trading/texts.ts";

/** Section "Revolut X connection" of the profile settings. */
export const RevolutXEdit: FC = () => {
  const { t } = useTranslation();
  const isAvailable = !!useTradingStatus().data;
  const { data } = useTradingConnection(isAvailable);
  if (!isAvailable || !data) return null;

  const status = data.connection?.status ?? "disconnected";
  return (
    <div className="padding-bottom tw-pb-4">
      <h3 className="tw-mb-4 tw-text-lg sm:tw-text-xl lg:tw-text-2xl">{t("Revolut X connection")}</h3>
      <p className="tw-text-sm sm:tw-text-base">
        {t("Connect your Revolut X account so that your investment plans can be traded automatically.")}
      </p>
      <div className="tw-flex tw-flex-wrap tw-items-center tw-gap-4">
        <TradingBadge {...connectionLook(status)} />
        <Button type="link" to={routes.profile.revolutX}>
          {status === "disconnected" ? t("Connect Revolut X") : t("Manage the connection")}
        </Button>
      </div>
    </div>
  );
};
