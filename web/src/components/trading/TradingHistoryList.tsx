import { FC, useState } from "react";
import { Form } from "react-bootstrap";
import { useTranslation } from "react-i18next";
import { Pagination } from "../reusable/Pagiation.tsx";
import { SpinnerLoader } from "../reusable/SpinnerLoader.tsx";
import { TradingBadge } from "./TradingBadge.tsx";
import { useTradingHistory } from "../../utils/hooks/queries/useTrading.ts";
import { historyDetails, stateLook } from "../../utils/trading/texts.ts";
import { formatAmount, formatDateTime, formatEur, formatPrice } from "../../utils/trading/format.ts";
import type { TradingHistoryItem, TradingStrategy } from "../../utils/types/trading.ts";

const PER_PAGE = 20;

const HistoryItem: FC<{ item: TradingHistoryItem }> = ({ item }) => {
  const { t, i18n } = useTranslation();
  const language = i18n.language;
  const isTraded = (item.filled_base ?? 0) > 0;
  const fee = item.fee === null
    ? null
    : item.fee_currency && item.fee_currency !== "EUR"
      ? `${formatAmount(item.fee, language)} ${item.fee_currency}`
      : formatPrice(item.fee, language);

  return (
    <li className="tw-grid tw-grid-cols-1 tw-gap-x-4 tw-gap-y-1 tw-border-0 tw-border-b tw-border-solid tw-border-stone-600 tw-py-3 md:tw-grid-cols-[11rem_1fr_auto]">
      <div className="tw-text-stone-300">
        {formatDateTime(item.slot_utc, language)}
        <span className="tw-block tw-text-xs tw-text-stone-400">{item.strategy_name}</span>
      </div>
      <div>
        {item.asset_label && (
          <div>
            {item.side === "sell" ? t("Sale") : t("Purchase")} <strong>{item.asset_label}</strong>
            {isTraded && `: ${formatAmount(item.filled_base ?? 0, language)} ${item.asset_label}`}
          </div>
        )}
        {historyDetails(t, language, item).map((detail) => (
          <div key={detail} className="tw-text-xs tw-text-stone-300 sm:tw-text-sm">{detail}</div>
        ))}
      </div>
      <div className="md:tw-text-right">
        {isTraded && (
          <>
            <strong>{formatEur(item.filled_quote_eur ?? 0, language)}</strong>
            <span className="tw-block tw-text-xs tw-text-stone-400">
              {item.avg_price !== null && `${t("Price")} ${formatPrice(item.avg_price, language)}`}
              {fee !== null && `, ${t("fee")} ${fee}`}
            </span>
          </>
        )}
        <div className="tw-mt-1"><TradingBadge {...stateLook(item.state)} /></div>
      </div>
    </li>
  );
};

/** With `asset`, only the orders of that coin, without the choice of a strategy. */
export const TradingHistoryList: FC<{ strategies: TradingStrategy[]; asset?: string }> = ({ strategies, asset }) => {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const [strategyId, setStrategyId] = useState<number | null>(null);
  const { data, isError } = useTradingHistory(page, PER_PAGE, strategyId, asset ?? null);

  return (
    <>
      {!asset && strategies.length > 1 && (
        <Form.Select
          aria-label={t("Strategy")}
          className="select-box-outline tw-mb-3 tw-w-full !tw-pr-10 sm:tw-w-auto sm:tw-min-w-[240px]"
          value={strategyId ?? ""}
          onChange={(e) => {
            setStrategyId(e.target.value ? Number(e.target.value) : null);
            setPage(1);
          }}
        >
          <option value="">{t("All strategies")}</option>
          {strategies.map((strategy) => <option key={strategy.id} value={strategy.id}>{strategy.name}</option>)}
        </Form.Select>
      )}
      {isError && <p className="tw-text-red">{t("The history could not be loaded.")}</p>}
      {!data && !isError && <SpinnerLoader />}
      {data?.total === 0 && <p className="tw-mb-0 tw-text-stone-300">{t("There are no trades yet.")}</p>}
      {data && data.total > 0 && (
        <>
          <ul className="tw-m-0 tw-mb-4 tw-list-none tw-p-0">
            {data.items.map((item) => <HistoryItem key={`${item.kind}-${item.item_id}`} item={item} />)}
          </ul>
          {data.total > PER_PAGE && (
            <Pagination currentPage={page} totalPages={Math.ceil(data.total / PER_PAGE)} onPageChange={setPage} />
          )}
        </>
      )}
    </>
  );
};
