import { FC, useState } from "react";
import { Form } from "react-bootstrap";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { routes } from "../../utils/constants";
import { CustomSwal } from "../../utils/functions/customSwal.ts";
import {
  confirmStrategy,
  createStrategyFromPlan,
  getTradingError,
  previewPlan,
  resumeStrategy,
  stopStrategy,
} from "../../utils/api/tradingService.ts";
import {
  TRADING_QUERY_KEY,
  useIsTradingRunning,
  useTradingConnection,
  useTradingStatus,
  useTradingStrategies,
} from "../../utils/hooks/queries/useTrading.ts";
import { errorText, reasonText, strategyLook } from "../../utils/trading/texts.ts";
import type { TradingFrequency, TradingOrderMode } from "../../utils/types/trading.ts";
import { showToast } from "../toast/toastHelper.tsx";
import { TradingBadge } from "./TradingBadge.tsx";
import { TradingPreviewModal } from "./TradingPreviewModal.tsx";

type Props = {
  planId: number;
  planName: string;
  frequency: string;
  dayOfPeriod: number | null;
  hour: number | null;
  hasSellLight: boolean;
};

/** Switch "Trade automatically" of one investment plan. Renders nothing where the service does not exist. */
export const PlanAutoTrading: FC<Props> = ({ planId, planName, frequency, dayOfPeriod, hour, hasSellLight }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isAvailable = !!useTradingStatus().data;
  const { data: connectionData } = useTradingConnection(isAvailable);
  const { data: strategies } = useTradingStrategies(isAvailable);
  const isRunning = useIsTradingRunning();
  const [showPreview, setShowPreview] = useState(false);

  if (!isAvailable || !connectionData || !strategies) return null;

  const strategy = strategies.find((s) => s.investment_plan_id === planId && s.status !== "stopped");
  const connectionStatus = connectionData.connection?.status;
  const isConnected = connectionStatus === "verified" || connectionStatus === "pending";

  const switchOff = async (id: number) => {
    const answer = await CustomSwal.fire({
      icon: "question",
      title: t("Stop trading this plan?"),
      text: t("Open orders will be cancelled. What has been bought stays on your account. If you switch the plan on again, the strategy continues with its history."),
      showCancelButton: true,
      confirmButtonText: t("Stop trading"),
      cancelButtonText: t("Cancel"),
    });
    if (!answer.isConfirmed) return;
    try {
      await stopStrategy(id);
    } catch (error) {
      showToast.error(errorText(t, getTradingError(error)));
    } finally {
      await queryClient.invalidateQueries({ queryKey: TRADING_QUERY_KEY });
    }
  };

  const handleChange = () => {
    if (strategy?.status === "active") void switchOff(strategy.id);
    else if (!isConnected) navigate(routes.profile.revolutX);
    else setShowPreview(true);
  };

  const activate = (compositionHash: string, orderMode: TradingOrderMode) => {
    if (strategy?.status === "needs_confirmation") return confirmStrategy(strategy.id, compositionHash, orderMode);
    if (strategy?.status === "paused") return resumeStrategy(strategy.id, orderMode);
    return createStrategyFromPlan(planId, compositionHash, orderMode);
  };

  return (
    <div className="tw-flex tw-flex-wrap tw-items-center tw-gap-x-4 tw-gap-y-2 tw-text-sm sm:tw-text-base">
      <Form.Check
        type="switch"
        id={`auto-trading-${planId}`}
        label={t("Trade automatically")}
        checked={strategy?.status === "active"}
        onChange={handleChange}
        className="tw-mb-0"
      />
      {strategy && <TradingBadge {...strategyLook(strategy.status, isRunning)} />}
      {strategy && strategy.status !== "active" && strategy.status_reason && (
        <span className="tw-text-stone-300">{reasonText(t, strategy.status_reason)}</span>
      )}
      {strategy && <Link to={routes.profile.autoTrading} className="tw-underline">{t("Trades and history")}</Link>}
      {!strategy && !isConnected && (
        <Link to={routes.profile.revolutX} className="tw-underline">{t("You need to connect Revolut X first.")}</Link>
      )}
      {showPreview && (
        <TradingPreviewModal
          title={`${t("Trade automatically")}: ${planName}`}
          schedule={{ frequency: frequency as TradingFrequency, day_of_period: dayOfPeriod, hour }}
          hasSellLight={hasSellLight}
          loadPreview={() => previewPlan(planId)}
          orderMode={strategy?.order_mode}
          activate={activate}
          onClose={() => setShowPreview(false)}
          onDone={() => setShowPreview(false)}
        />
      )}
    </div>
  );
};
