import { FC } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { PlanAutoTrading } from "./PlanAutoTrading.tsx";
import { getInvestmentPlansDetails } from "../../utils/api/investmentPlanService.ts";
import { TRADING_QUERY_KEY, useTradingStatus } from "../../utils/hooks/queries/useTrading.ts";

/** The switch for the plan form. It reads the saved plan: unsaved changes in the form are not traded. */
export const SavedPlanAutoTrading: FC<{ planId: number }> = ({ planId }) => {
  const { t } = useTranslation();
  const isAvailable = !!useTradingStatus().data;
  const { data: plans } = useQuery({
    queryKey: [...TRADING_QUERY_KEY, "saved-plans"],
    queryFn: async () => (await getInvestmentPlansDetails()).data,
    enabled: isAvailable,
    staleTime: 0,
  });
  const plan = plans?.find((p) => Number(p.id) === planId);
  if (!plan) return null;

  return (
    <div>
      <PlanAutoTrading
        planId={planId}
        planName={plan.name}
        frequency={plan.frequency}
        dayOfPeriod={plan.day_of_period}
        hour={plan.investment_hour}
        hasSellLight={!!plan.sell_traffic_light_id}
      />
      <p className="tw-mb-0 tw-mt-2 tw-text-xs tw-text-stone-400 sm:tw-text-sm">
        {t("Only saved changes are traded. After a change of coins you confirm the new composition.")}
      </p>
    </div>
  );
};
