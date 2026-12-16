import { FC, ReactNode } from "react";

const TONES = {
  bad: "tw-border-red",
  waiting: "tw-border-secondary",
  good: "tw-border-green",
};

type Props = { tone: keyof typeof TONES; children: ReactNode };

export const TradingNotice: FC<Props> = ({ tone, children }) => (
  <div
    role="status"
    className={`tw-mb-4 tw-flex tw-flex-wrap tw-items-center tw-justify-between tw-gap-3 tw-rounded-xl tw-border tw-border-solid tw-bg-tertiary tw-px-4 tw-py-3 tw-text-sm sm:tw-text-base ${TONES[tone]}`}
  >
    {children}
  </div>
);
