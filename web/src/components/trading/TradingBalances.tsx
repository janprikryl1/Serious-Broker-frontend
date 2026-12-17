import { FC, useState } from "react";
import { useTranslation } from "react-i18next";
import { FiChevronRight } from "react-icons/fi";
import { CoinDetailModal } from "./CoinDetailModal.tsx";
import { useTradingPairs } from "../../utils/hooks/queries/useTrading.ts";
import { formatAmount, formatDateTime, formatEur } from "../../utils/trading/format.ts";
import type { TradingBalance, TradingSide, TradingStrategy } from "../../utils/types/trading.ts";

type Props = {
  balances: TradingBalance[];
  updatedAt: string | null;
  strategies?: TradingStrategy[];
  /** Opens the form with this coin; without it the coins are not clickable. */
  onTrade?: (side: TradingSide, asset: string) => void;
};

export const TradingBalances: FC<Props> = ({ balances, updatedAt, strategies = [], onTrade }) => {
  const { t, i18n } = useTranslation();
  const { data: pairs } = useTradingPairs(true);
  const [opened, setOpened] = useState<TradingBalance | null>(null);
  const format = (asset: string, value: number) =>
    asset === "EUR" ? formatEur(value, i18n.language) : formatAmount(value, i18n.language);

  if (balances.length === 0) {
    return <p className="tw-mb-0 tw-text-stone-300">{t("There is nothing on the account, or the balances have not been loaded yet.")}</p>;
  }
  return (
    <>
      <ul className="tw-m-0 tw-grid tw-list-none tw-grid-cols-1 tw-gap-x-8 tw-p-0 sm:tw-grid-cols-2 lg:tw-grid-cols-3">
        {balances.map((balance) => {
          const { asset, available, total } = balance;
          const amount = (
            <span className="tw-text-right">
              {format(asset, total)}
              {available !== total && (
                <span className="tw-block tw-text-xs tw-text-stone-400">{t("available")}: {format(asset, available)}</span>
              )}
            </span>
          );
          // EUR is what coins are bought with, it has no history of its own.
          const clickable = onTrade && asset !== "EUR";
          return (
            <li key={asset} className="tw-border-0 tw-border-b tw-border-solid tw-border-stone-600">
              {clickable ? (
                <button
                  type="button"
                  onClick={() => setOpened(balance)}
                  className="tw-flex tw-w-full tw-items-center tw-justify-between tw-gap-3 tw-rounded-md tw-border-0 tw-bg-transparent tw-px-1 tw-py-2 tw-text-start tw-text-white tw-transition-colors hover:tw-bg-[var(--tertiary-color)]"
                  aria-label={t("Details of {{asset}}", { asset })}
                >
                  <strong>{asset}</strong>
                  <span className="tw-flex tw-items-center tw-gap-2">
                    {amount}
                    <FiChevronRight className="tw-shrink-0 tw-text-secondary" />
                  </span>
                </button>
              ) : (
                <div className="tw-flex tw-justify-between tw-gap-3 tw-px-1 tw-py-2">
                  <strong>{asset}</strong>
                  {amount}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {updatedAt && (
        <p className="tw-mb-0 tw-mt-3 tw-text-xs tw-text-stone-400">{t("Updated")}: {formatDateTime(updatedAt, i18n.language)}</p>
      )}
      {opened && onTrade && (
        <CoinDetailModal
          balance={opened}
          isTradable={!!pairs?.some((pair) => pair.asset_label === opened.asset)}
          strategies={strategies}
          onClose={() => setOpened(null)}
          onTrade={(side, asset) => {
            setOpened(null);
            onTrade(side, asset);
          }}
        />
      )}
    </>
  );
};
