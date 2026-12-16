import { FC, ReactNode } from "react";
import { GlassCard } from "../reusable/GlassCard.tsx";

type Props = {
  title?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
};

export const TradingCard: FC<Props> = ({ title, action, children }) => (
  <GlassCard shrinkPadding className="tw-mb-6 tw-text-sm sm:tw-text-base">
    {(title || action) && (
      <div className="tw-mb-4 tw-flex tw-flex-wrap tw-items-center tw-justify-between tw-gap-3">
        {title && <h4 className="tw-mb-0 tw-text-base sm:tw-text-lg lg:tw-text-xl">{title}</h4>}
        {action}
      </div>
    )}
    {children}
  </GlassCard>
);
