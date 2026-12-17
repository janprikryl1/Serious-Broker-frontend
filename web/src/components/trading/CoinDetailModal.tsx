import { FC } from "react";
import { Modal } from "react-bootstrap";
import { useTranslation } from "react-i18next";
import { Button, ButtonColor } from "../reusable/Button.tsx";
import { TradingHistoryList } from "./TradingHistoryList.tsx";
import { formatAmount } from "../../utils/trading/format.ts";
import type { TradingBalance, TradingSide, TradingStrategy } from "../../utils/types/trading.ts";

type Props = {
  balance: TradingBalance;
  /** The coin can be traded for EUR on Revolut X. */
  isTradable: boolean;
  strategies: TradingStrategy[];
  onTrade: (side: TradingSide, asset: string) => void;
  onClose: () => void;
};

/** One coin of the account: its balance, its automatic trades and a shortcut to buy or sell it. */
export const CoinDetailModal: FC<Props> = ({ balance, isTradable, strategies, onTrade, onClose }) => {
  const { t, i18n } = useTranslation();
  const { asset, available, total } = balance;

  return (
    <Modal show onHide={onClose} centered size="lg" scrollable contentClassName="custom-modal" backdropClassName="custom-backdrop">
      <Modal.Header closeButton closeVariant="white" className="tw-border-0">
        <Modal.Title className="tw-text-lg sm:tw-text-xl">{asset}</Modal.Title>
      </Modal.Header>
      <Modal.Body className="tw-text-sm sm:tw-text-base">
        <div className="tw-mb-5 tw-grid tw-grid-cols-2 tw-gap-3">
          <div className="tw-rounded-xl tw-border tw-border-solid tw-border-white/10 tw-bg-white/[0.04] tw-p-4">
            <div className="tw-mb-1 tw-text-xs tw-uppercase tw-tracking-wide tw-text-stone-400">{t("On the account")}</div>
            <div className="tw-font-medium">{formatAmount(total, i18n.language)} {asset}</div>
          </div>
          <div className="tw-rounded-xl tw-border tw-border-solid tw-border-white/10 tw-bg-white/[0.04] tw-p-4">
            <div className="tw-mb-1 tw-text-xs tw-uppercase tw-tracking-wide tw-text-stone-400">{t("available")}</div>
            <div className="tw-font-medium">{formatAmount(available, i18n.language)} {asset}</div>
          </div>
        </div>

        {isTradable ? (
          <div className="tw-mb-6 tw-flex tw-flex-wrap tw-gap-3">
            <Button onClick={() => onTrade("buy", asset)} className="tw-px-8">{t("Buy {{asset}}", { asset })}</Button>
            <Button
              color={ButtonColor.gray1}
              fontColor="var(--white-color)"
              disabled={available <= 0}
              onClick={() => onTrade("sell", asset)}
              className="tw-px-8"
            >
              {t("Sell {{asset}}", { asset })}
            </Button>
          </div>
        ) : (
          <p className="tw-mb-6 tw-text-stone-400">{t("The coin cannot be traded for EUR on Revolut X")}</p>
        )}

        <h5 className="tw-mb-2 tw-text-base sm:tw-text-lg">{t("Automatic trades of this coin")}</h5>
        <TradingHistoryList strategies={strategies} asset={asset} />
      </Modal.Body>
    </Modal>
  );
};
