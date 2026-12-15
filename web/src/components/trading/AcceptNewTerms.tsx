import { FC, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "../reusable/Button.tsx";
import { TradingCard } from "./TradingCard.tsx";
import { ConsentChecks } from "./ConsentChecks.tsx";
import { NO_CONSENTS } from "../../utils/trading/consents.ts";
import { routes } from "../../utils/constants";
import { TRADING_TERMS_VERSION } from "../../utils/constants/tradingTerms.ts";
import { getTradingError, saveTradingConnection } from "../../utils/api/tradingService.ts";
import { TRADING_QUERY_KEY } from "../../utils/hooks/queries/useTrading.ts";
import { errorText } from "../../utils/trading/texts.ts";

export const AcceptNewTerms: FC = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [consents, setConsents] = useState(NO_CONSENTS);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const accept = async () => {
    setIsSending(true);
    setError(null);
    try {
      await saveTradingConnection({ consent_version: TRADING_TERMS_VERSION, consents });
      await queryClient.invalidateQueries({ queryKey: TRADING_QUERY_KEY });
    } catch (e) {
      setError(errorText(t, getTradingError(e)));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <TradingCard title={t("The terms of use have changed")}>
      <p>{t("New trades are stopped until you accept the new version.")}</p>
      <p><Link to={routes.tradingTerms} target="_blank" className="tw-underline">{t("Read the terms of use")}</Link></p>
      <ConsentChecks consents={consents} onChange={setConsents} />
      {error && <p role="alert" className="tw-text-red">{error}</p>}
      <Button onClick={accept} disabled={isSending || !Object.values(consents).every(Boolean)}>{t("Accept the new terms")}</Button>
    </TradingCard>
  );
};
