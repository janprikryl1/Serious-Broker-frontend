import { FC } from "react";
import { useTranslation } from "react-i18next";
import { formatAmount, formatDateTime, formatEur } from "../../utils/trading/format.ts";
import type { TradingBalance } from "../../utils/types/trading.ts";

type Props = { balances: TradingBalance[]; updatedAt: string | null };

export const TradingBalances: FC<Props> = ({ balances, updatedAt }) => {
  const { t, i18n } = useTranslation();
  const format = (asset: string, value: number) =>
    asset === "EUR" ? formatEur(value, i18n.language) : formatAmount(value, i18n.language);

  if (balances.length === 0) {
    return <p className="tw-mb-0 tw-text-stone-300">{t("There is nothing on the account, or the balances have not been loaded yet.")}</p>;
  }
  return (
    <>
      <ul className="tw-m-0 tw-grid tw-list-none tw-grid-cols-1 tw-gap-x-8 tw-p-0 sm:tw-grid-cols-2 lg:tw-grid-cols-3">
        {balances.map(({ asset, available, total }) => (
          <li key={asset} className="tw-flex tw-justify-between tw-gap-3 tw-border-0 tw-border-b tw-border-solid tw-border-stone-600 tw-py-2">
            <strong>{asset}</strong>
            <span className="tw-text-right">
              {format(asset, total)}
              {available !== total && (
                <span className="tw-block tw-text-xs tw-text-stone-400">{t("available")}: {format(asset, available)}</span>
              )}
            </span>
          </li>
        ))}
      </ul>
      {updatedAt && (
        <p className="tw-mb-0 tw-mt-3 tw-text-xs tw-text-stone-400">{t("Updated")}: {formatDateTime(updatedAt, i18n.language)}</p>
      )}
    </>
  );
};
