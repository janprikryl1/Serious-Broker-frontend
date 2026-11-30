import type { FC } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { AI_CHAT_DRAFT_PATHS, type AiChatDraftLocationState } from "../../utils/functions/aiChatDraft.ts";
import type { AiChatDraft } from "../../utils/types/aiChat.ts";

type Props = {
  draft: AiChatDraft;
  /** Po otevření formuláře (na mobilu widget zavře sheet). */
  onOpen: () => void;
};

const formatPercent = (fraction: number) => `${Math.round(fraction * 1000) / 10} %`;

/**
 * Karta pod odpovědí asistenta s předvyplněným formulářem (portfolio,
 * investiční plán, semafor). Tlačítko otevře běžný formulář webu s daty
 * v `location.state`; uložení je na uživateli.
 */
export const AiChatDraftCard: FC<Props> = ({ draft, onOpen }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  let title: string;
  let details: string[];
  switch (draft.kind) {
    case "portfolio":
      title = t("Portfolio (AI draft)");
      details = [draft.form.assets.map((asset) => `${asset.asset_label} ${formatPercent(asset.allocation)}`).join(", ")];
      break;
    case "investment_plan": {
      const frequency = { day: t("Every day"), week: t("Every week"), month: t("Every month") }[draft.form.frequency];
      title = t("Investment plan (AI draft)");
      details = [
        draft.form.index_name,
        [draft.form.investment_amount !== null ? `${draft.form.investment_amount} ${draft.form.currency}` : null, frequency]
          .filter(Boolean)
          .join(", "),
      ];
      break;
    }
    case "traffic_light":
      title = t(draft.form.type === "buy" ? "Buy traffic light (AI draft)" : "Sell traffic light (AI draft)");
      details = [t("Rules: {{count}}", { count: draft.form.triggers.length })];
      break;
  }

  const open = () => {
    const state: AiChatDraftLocationState = { aiDraft: draft };
    navigate(AI_CHAT_DRAFT_PATHS[draft.kind], { state });
    onOpen();
  };

  return (
    <div className="ai-chat__draft">
      <p className="ai-chat__draft-title">
        {title}: <strong>{draft.form.name}</strong>
      </p>
      {details.map((line) => (
        <p key={line} className="ai-chat__draft-detail">
          {line}
        </p>
      ))}
      <button type="button" className="ai-chat__draft-open" onClick={open}>
        {t("Open pre-filled form")}
      </button>
      <p className="ai-chat__draft-note">{t("Nothing is saved until you check the form and save it.")}</p>
    </div>
  );
};
