import { FC } from "react";
import { Form } from "react-bootstrap";
import { useTranslation } from "react-i18next";
import type { TradingConsents } from "../../utils/types/trading.ts";

const LABELS: Record<keyof TradingConsents, string> = {
  terms: "I have read the terms of use and agree to them.",
  risk: "I understand that real orders are made with my money and that I can lose all of it.",
  no_withdrawal: "I confirm that the API key has no permission to withdraw or transfer money.",
};

type Props = {
  consents: TradingConsents;
  onChange: (consents: TradingConsents) => void;
};

export const ConsentChecks: FC<Props> = ({ consents, onChange }) => {
  const { t } = useTranslation();
  return (
    <div className="tw-mb-4 tw-flex tw-flex-col tw-gap-2">
      {(Object.keys(LABELS) as (keyof TradingConsents)[]).map((key) => (
        <Form.Check
          key={key}
          type="checkbox"
          id={`trading-consent-${key}`}
          label={t(LABELS[key])}
          checked={consents[key]}
          onChange={(e) => onChange({ ...consents, [key]: e.target.checked })}
        />
      ))}
    </div>
  );
};
