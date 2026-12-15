import { FC } from "react";
import { useTranslation } from "react-i18next";

const TONES = {
  good: "tw-border-green tw-text-green",
  bad: "tw-border-red tw-text-red",
  waiting: "tw-border-secondary tw-text-secondary",
  neutral: "tw-border-stone-500 tw-text-stone-300",
};

export const TradingBadge: FC<{ label: string; tone: keyof typeof TONES }> = ({ label, tone }) => {
  const { t } = useTranslation();
  return (
    <span className={`tw-inline-block tw-whitespace-nowrap tw-rounded-full tw-border tw-border-solid tw-px-3 tw-py-0.5 tw-text-xs sm:tw-text-sm ${TONES[tone]}`}>
      {t(label)}
    </span>
  );
};
