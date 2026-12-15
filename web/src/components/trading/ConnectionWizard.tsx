import { FC, FormEvent, ReactNode, useState } from "react";
import { Form } from "react-bootstrap";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { Button, ButtonColor } from "../reusable/Button.tsx";
import { SpinnerLoader } from "../reusable/SpinnerLoader.tsx";
import { showToast } from "../toast/toastHelper.tsx";
import { TradingCard } from "./TradingCard.tsx";
import { TradingNotice } from "./TradingNotice.tsx";
import { ConsentChecks } from "./ConsentChecks.tsx";
import { NO_CONSENTS } from "../../utils/trading/consents.ts";
import { getTradingError, saveTradingConnection } from "../../utils/api/tradingService.ts";
import { TRADING_QUERY_KEY, useTradingPublicKey } from "../../utils/hooks/queries/useTrading.ts";
import { errorText } from "../../utils/trading/texts.ts";
import { routes } from "../../utils/constants";
import { TRADING_TERMS_VERSION } from "../../utils/constants/tradingTerms.ts";
import type { TradingConsents } from "../../utils/types/trading.ts";
import signInImage from "../../assets/trading/revolut_x_sign_in.webp";
import newKeyImage from "../../assets/trading/revolut_x_new_key.webp";

const REVOLUT_X_URL = "https://exchange.revolut.com/";

const Step: FC<{ number: number; title: string; children: ReactNode }> = ({ number, title, children }) => (
  <TradingCard title={<><span className="tw-mr-2 tw-text-secondary">{number}.</span>{title}</>}>{children}</TradingCard>
);

type Props = {
  consentVersion: string;
  onConnected: () => void;
};

export const ConnectionWizard: FC<Props> = ({ consentVersion, onConnected }) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { data: publicKey, isError: isKeyError } = useTradingPublicKey(true);
  const [apiKey, setApiKey] = useState("");
  const [consents, setConsents] = useState<TradingConsents>(NO_CONSENTS);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isCurrentTerms = consentVersion === TRADING_TERMS_VERSION;

  const copyKey = async () => {
    if (!publicKey) return;
    try {
      await navigator.clipboard.writeText(publicKey.public_key);
      showToast.success(t("The public key is copied."));
    } catch {
      showToast.error(t("Copying did not work. Select the key and copy it by hand."));
    }
  };

  const downloadKey = () => {
    if (!publicKey) return;
    const url = URL.createObjectURL(new Blob([publicKey.public_key], { type: "application/x-pem-file" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "serious_broker_public_key.pem";
    link.click();
    URL.revokeObjectURL(url);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setIsSending(true);
    setError(null);
    try {
      await saveTradingConnection({ api_key: apiKey.trim(), consent_version: TRADING_TERMS_VERSION, consents });
      setApiKey("");
      onConnected();
      await queryClient.invalidateQueries({ queryKey: TRADING_QUERY_KEY });
    } catch (e) {
      setError(errorText(t, getTradingError(e)));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <>
      <Step number={1} title={t("Copy our public key")}>
        <p>{t("The public key is the same for everybody and it is not secret. It only lets Revolut X check that an order was really signed by us.")}</p>
        {isKeyError && <p className="tw-text-red">{t("The public key could not be loaded. Reload the page.")}</p>}
        {!publicKey && !isKeyError && <SpinnerLoader />}
        {publicKey && (
          <>
            <pre className="tw-mb-4 tw-overflow-x-auto tw-rounded-lg tw-bg-black tw-p-3 tw-text-xs tw-text-stone-200 sm:tw-text-sm">{publicKey.public_key}</pre>
            <div className="tw-flex tw-flex-wrap tw-gap-3">
              <Button onClick={copyKey}>{t("Copy the public key")}</Button>
              <Button color={ButtonColor.gray1} fontColor="var(--white-color)" onClick={downloadKey}>{t("Download the .pem file")}</Button>
            </div>
          </>
        )}
      </Step>

      <Step number={2} title={t("Upload it to Revolut X")}>
        <ol className="tw-mb-4 tw-flex tw-flex-col tw-gap-2 tw-pl-5">
          <li>
            {t("Open Revolut X and sign in")}:{" "}
            <a href={REVOLUT_X_URL} target="_blank" rel="noopener noreferrer" className="tw-underline">exchange.revolut.com</a>
          </li>
          <li>{t("We recommend creating a separate sub-account and moving only the amount for this trial to it.")}</li>
          <li>{t("Click the profile icon, choose “API keys” and then “+ New”.")}</li>
          <li>{t("In “Account” choose the sub-account. The key then works only with the money on it.")}</li>
          <li>{t("As the name enter for example Serious Broker and paste the whole public key, including the lines BEGIN and END.")}</li>
          <li>{t("Tick “Spot trading”. Do not allow anything else, especially not withdrawals.")}</li>
          <li>{t("Set the expiry date to as long as you want to use the service, we recommend at least two years. Then save the key.")}</li>
        </ol>
        <div className="tw-grid tw-grid-cols-1 tw-gap-4 md:tw-grid-cols-2">
          <img src={signInImage} alt={t("Signing in to Revolut X")} loading="lazy" className="tw-w-full tw-rounded-lg" />
          <img src={newKeyImage} alt={t("Creating an API key in Revolut X")} loading="lazy" className="tw-w-full tw-rounded-lg" />
        </div>
      </Step>

      {!isCurrentTerms ? (
        <TradingNotice tone="bad">{t("The terms have changed. Reload the page and read them again.")}</TradingNotice>
      ) : (
        <form onSubmit={submit} autoComplete="off">
          <Step number={3} title={t("Insert the API key")}>
            <Form.Label htmlFor="revolut-x-api-key" className="tw-mb-2">{t("Copy the API key that Revolut X shows after saving")}</Form.Label>
            <input
              id="revolut-x-api-key"
              type="password"
              autoComplete="off"
              spellCheck={false}
              className="ph-no-capture outline-input tw-w-full"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
            />
            <p className="tw-mb-0 tw-mt-3 tw-text-stone-300">
              {t("We store the key encrypted and the website itself cannot read it. You can revoke it in Revolut X at any time.")}
            </p>
          </Step>

          <Step number={4} title={t("Confirm your consent")}>
            <ConsentChecks consents={consents} onChange={setConsents} />
            <p className="tw-mb-4">
              <Link to={routes.tradingTerms} target="_blank" className="tw-underline">{t("Read the terms of use")}</Link>
            </p>
            {error && <p role="alert" className="tw-text-red">{error}</p>}
            <Button type="submit" disabled={isSending || !apiKey.trim() || !Object.values(consents).every(Boolean)}>
              {t("Connect")}
            </Button>
          </Step>
        </form>
      )}
    </>
  );
};
