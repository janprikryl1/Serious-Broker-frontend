import { FC } from "react";
import { useTranslation } from "react-i18next";
import { matchPath, useLocation } from "react-router-dom";
import { CiWarning } from "react-icons/ci";
import { routes } from "../../utils/constants";
import { useTradingStatus } from "../../utils/hooks/queries/useTrading.ts";

const PAGES = [
  routes.profile.autoTrading,
  routes.profile.revolutX,
  routes.profile.myInvestmentPlans,
  routes.profile.editInvestmentPlan,
  routes.profile.newInvestmentPlanFromDraft,
  routes.profile.newInvestmentPlanName,
  routes.profile.newInvestmentPlanIntro,
  `${routes.profile.newInvestmentPlan}/*`,
];

/** Cannot be closed on purpose: the orders are real. */
export const TradingTrialBanner: FC = () => {
  const { pathname } = useLocation();
  const isTradingPage = PAGES.some((path) => matchPath(path, pathname));
  return isTradingPage ? <Banner /> : null;
};

const Banner: FC = () => {
  const { t } = useTranslation();
  const { data: status } = useTradingStatus();
  if (!status) return null;

  return (
    <aside className="tw-w-full tw-bg-secondary tw-text-black">
      <div className="tw-mx-auto tw-flex tw-max-w-screen-xl tw-items-center tw-justify-center tw-gap-3 tw-px-4 tw-py-2 sm:tw-px-6">
        <CiWarning className="tw-h-6 tw-w-6 tw-shrink-0" aria-hidden="true" />
        <p className="tw-m-0 tw-text-xs tw-leading-snug tw-text-black sm:tw-text-sm">
          <strong>{t("Trial version.")}</strong>{" "}
          {t("We are still testing automatic trading through Revolut X. The orders are real, though, and they are made with your money.")}
        </p>
      </div>
    </aside>
  );
};
