import { FC } from "react";
import { useTranslation } from "react-i18next";
import { TitleHeader } from "../../components/about/TitleHeader.tsx";
import { TRADING_TERMS, TRADING_TERMS_VERSION } from "../../utils/constants/tradingTerms.ts";

export const TradingTerms: FC = () => {
  const { t, i18n } = useTranslation();
  const isCzech = i18n.language.startsWith("cs");

  return (
    <>
      <TitleHeader title={t("Terms of use")} text={`${t("Version")} ${TRADING_TERMS_VERSION}`} />
      <div className="container tw-pb-12 tw-text-sm tw-leading-relaxed sm:tw-text-base">
        {!isCzech && <p>{t("The terms are available in Czech only. The contract is concluded in Czech.")}</p>}
        <div lang="cs">
          {TRADING_TERMS.map(({ kind, text }) => {
            if (kind === "heading") return <h2 key={text} className="tw-mb-3 tw-mt-8 tw-text-lg sm:tw-text-xl">{text}</h2>;
            if (kind === "item") return <p key={text} className="tw-mb-2 tw-border-0 tw-border-l-2 tw-border-solid tw-border-secondary tw-pl-4">{text}</p>;
            return <p key={text} className="tw-mb-3 tw-break-words">{text}</p>;
          })}
        </div>
      </div>
    </>
  );
};
