import { type FC, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { aiChatConfig } from "../../env.ts";
import { getFearGreed } from "../../utils/api/fearGreedService.ts";
import { openAiChat } from "../../utils/functions/aiChatDraft.ts";
import { useUserContext } from "../../utils/providers/providerUser.tsx";
import type {
  FearGreedBriefItem,
  FearGreedClassification,
  FearGreedResponse,
} from "../../utils/types/fearGreed.ts";

type Props = {
  /** Ticker kryptoměny - karta pak ukáže i její cenu (index je ale za celý trh). */
  coin?: string;
};

const BANDS: { key: FearGreedClassification; label: string; from: number }[] = [
  { key: "extreme_fear", label: "Extreme fear", from: 0 },
  { key: "fear", label: "Fear", from: 20 },
  { key: "neutral", label: "Neutral", from: 40 },
  { key: "greed", label: "Greed", from: 60 },
  { key: "extreme_greed", label: "Extreme greed", from: 80 },
];

type Slide =
  | { kind: "summary"; text: string }
  | { kind: "positive" | "negative"; item: FearGreedBriefItem };

/**
 * Karta „Nálada trhu“: index strachu a chamtivosti 0-100 v pěti barvách,
 * jeho vývoj a posuvné karty s dnešním přehledem trhu od AI (co může náladu
 * zlepšit, co zhoršit, se zdroji). Přehled se generuje jednou denně na
 * serveru; první návštěvník dne na něj chvíli počká.
 */
export const FearGreedCard: FC<Props> = ({ coin }) => {
  const { t, i18n } = useTranslation();
  const { user } = useUserContext();
  const [data, setData] = useState<FearGreedResponse | null>(null);
  const [failed, setFailed] = useState(false);
  const [briefLoading, setBriefLoading] = useState(false);
  const [slide, setSlide] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  const scrollTimerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    setData(null);
    setFailed(false);
    getFearGreed({ coin })
      .then(async (response) => {
        if (cancelled) return;
        setData(response.data);
        if (!response.data.brief && response.data.briefPending) {
          // Dnešní přehled ještě není: tenhle návštěvník ho nechá vygenerovat.
          setBriefLoading(true);
          try {
            const withBrief = await getFearGreed({ coin, brief: true });
            if (!cancelled) setData(withBrief.data);
          } catch {
            // Bez přehledu karta ukáže aspoň index.
          } finally {
            if (!cancelled) setBriefLoading(false);
          }
        }
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      window.clearTimeout(scrollTimerRef.current);
    };
  }, [coin]);

  if (failed) return null;

  const locale = i18n.language.startsWith("cs") ? "cs-CZ" : "en-US";
  const brief = data?.brief ? (i18n.language.startsWith("cs") ? data.brief.cs : data.brief.en) : null;
  const slides: Slide[] = brief
    ? [
        { kind: "summary", text: brief.summary },
        ...brief.positives.map((item) => ({ kind: "positive" as const, item })),
        ...brief.negatives.map((item) => ({ kind: "negative" as const, item })),
      ]
    : [];
  const band = data ? (BANDS.find((b) => b.key === data.index.classification) ?? BANDS[2]) : null;
  const chatAvailable = aiChatConfig.enabled && !user?.ai_chat_hidden;

  const goTo = (index: number) => {
    const next = Math.max(0, Math.min(slides.length - 1, index));
    setSlide(next);
    const track = trackRef.current;
    // Plynulost řeší CSS (scroll-behavior), takže funguje i bez animace při prefers-reduced-motion.
    if (track) track.scrollLeft = next * track.clientWidth;
  };

  const formatDate = (date: string) =>
    new Date(`${date}T12:00:00`).toLocaleDateString(locale, { day: "numeric", month: "numeric", year: "numeric" });
  const formatChange = (value: number | null) =>
    value === null ? "–" : `${value > 0 ? "+" : ""}${value.toLocaleString(locale, { maximumFractionDigits: 2 })} %`;

  return (
    <section className="fear-greed" aria-labelledby="fear-greed-title">
      <div className="fear-greed__index">
        <div className="fear-greed__head">
          <h2 id="fear-greed-title" className="fear-greed__title">
            {t("Market sentiment")}
          </h2>
          <span className="fear-greed__source">Fear & Greed · CoinMarketCap</span>
        </div>

        {data && band ? (
          <>
            <div className="fear-greed__value-row">
              <span className={`fear-greed__value fear-greed__value--${band.key}`}>{data.index.value}</span>
              <span className="fear-greed__band">{t(band.label)}</span>
            </div>

            {/* Stupnice 0-100 v pěti barvách se značkou aktuální hodnoty. */}
            <div
              className="fear-greed__scale"
              role="meter"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={data.index.value}
              aria-valuetext={`${data.index.value} – ${t(band.label)}`}
            >
              {BANDS.map((b) => (
                <span key={b.key} className={`fear-greed__segment fear-greed__segment--${b.key}`} />
              ))}
              <span className="fear-greed__marker" style={{ left: `${data.index.value}%` }} />
            </div>
            <div className="fear-greed__scale-labels" aria-hidden="true">
              <span>{t("Extreme fear")}</span>
              <span>{t("Extreme greed")}</span>
            </div>

            <dl className="fear-greed__trend">
              {(
                [
                  ["Yesterday", data.trend.yesterday],
                  ["A week ago", data.trend.week],
                  ["A month ago", data.trend.month],
                ] as const
              ).map(([label, value]) => (
                <div key={label}>
                  <dt>{t(label)}</dt>
                  <dd>{value ?? "–"}</dd>
                </div>
              ))}
            </dl>

            {data.coin && (
              <p className="fear-greed__coin">
                <strong>{data.coin.label}</strong>{" "}
                {data.coin.price.toLocaleString(locale, { maximumFractionDigits: data.coin.price >= 1 ? 2 : 6 })} €
                <span> · 24 h {formatChange(data.coin.change24h)}</span>
                <span> · {t("30 days")} {formatChange(data.coin.change30d)}</span>
              </p>
            )}
            <p className="fear-greed__note">
              {t("The index shows the mood of the whole crypto market, not of a single coin.")}
            </p>
            {/* Vysvětlení pro laiky; nativní <details> je přístupné bez vlastního stavu. */}
            <details className="fear-greed__about">
              <summary>{t("What is the Fear & Greed index?")}</summary>
              <p>
                {t(
                  "The Fear & Greed index measures the mood of investors on the crypto market on a scale from 0 to 100. CoinMarketCap calculates it every day from market data such as price momentum, volatility and trading activity, and from sentiment indicators."
                )}
              </p>
              <ul>
                <li>
                  <strong>0–19 {t("Extreme fear")}</strong>, <strong>20–39 {t("Fear")}</strong>:{" "}
                  {t("investors are worried and many sell, prices tend to be under pressure.")}
                </li>
                <li>
                  <strong>40–59 {t("Neutral")}</strong>: {t("no strong mood either way.")}
                </li>
                <li>
                  <strong>60–79 {t("Greed")}</strong>, <strong>80–100 {t("Extreme greed")}</strong>:{" "}
                  {t("optimism and buying prevail, sometimes to the point of euphoria.")}
                </li>
              </ul>
              <p>
                {t(
                  "Some investors read it as a contrarian signal (\"be greedy when others are fearful\"), but it does not predict prices. The overview next to it explains what is moving the mood today."
                )}
              </p>
            </details>
          </>
        ) : (
          <div className="fear-greed__skeleton" aria-busy="true" />
        )}
      </div>

      <div className="fear-greed__brief">
        <div className="fear-greed__brief-head">
          <h3 className="fear-greed__brief-title">{t("Today's market overview")}</h3>
          {slides.length > 1 && (
            <div className="fear-greed__nav">
              <button type="button" onClick={() => goTo(slide - 1)} disabled={slide === 0} aria-label={t("Previous")}>
                ‹
              </button>
              <button
                type="button"
                onClick={() => goTo(slide + 1)}
                disabled={slide === slides.length - 1}
                aria-label={t("Next")}
              >
                ›
              </button>
            </div>
          )}
        </div>

        {slides.length > 0 ? (
          <>
            <div
              ref={trackRef}
              className="fear-greed__track"
              onScroll={(event) => {
                // Aktivní snímek až po dojetí posunu, jinak by se během plynulé animace
                // přepisoval mezihodnotami a další klik by mířil vedle.
                const track = event.currentTarget;
                window.clearTimeout(scrollTimerRef.current);
                scrollTimerRef.current = window.setTimeout(() => {
                  setSlide(Math.round(track.scrollLeft / Math.max(1, track.clientWidth)));
                }, 150);
              }}
            >
              {slides.map((s, index) => (
                <article
                  // biome-ignore lint/suspicious/noArrayIndexKey: slides are rebuilt together with the brief
                  key={index}
                  className={`fear-greed__slide fear-greed__slide--${s.kind}`}
                  aria-roledescription={t("slide")}
                  aria-label={`${index + 1} / ${slides.length}`}
                >
                  {s.kind === "summary" ? (
                    <>
                      <span className="fear-greed__tag">{t("Where the market is now")}</span>
                      <p>{s.text}</p>
                    </>
                  ) : (
                    <>
                      <span className="fear-greed__tag">
                        {s.kind === "positive" ? t("Could improve the mood") : t("Could worsen the mood")}
                      </span>
                      <h4>{s.item.title}</h4>
                      <p>{s.item.text}</p>
                      <a href={s.item.source_url} target="_blank" rel="noopener noreferrer" className="fear-greed__link">
                        {s.item.source_title}
                        {s.item.date ? ` · ${formatDate(s.item.date)}` : ""}
                      </a>
                    </>
                  )}
                </article>
              ))}
            </div>
            <div className="fear-greed__dots" aria-hidden="true">
              {slides.map((s, index) => (
                <button
                  // biome-ignore lint/suspicious/noArrayIndexKey: one dot per slide
                  key={index}
                  type="button"
                  tabIndex={-1}
                  className={`fear-greed__dot fear-greed__dot--${s.kind}${index === slide ? " is-active" : ""}`}
                  onClick={() => goTo(index)}
                />
              ))}
            </div>
          </>
        ) : briefLoading ? (
          <p className="fear-greed__loading" role="status">
            <span className="fear-greed__spinner" aria-hidden="true" />
            {t("Preparing today's market overview from the latest news. It takes a few seconds…")}
          </p>
        ) : (
          data && <p className="fear-greed__empty">{t("Today's overview is not available right now.")}</p>
        )}

        <div className="fear-greed__footer">
          {data?.brief && (
            <p>
              {t("Prepared by AI from current news on {{date}}. This is not investment advice.", {
                date: formatDate(data.brief.date),
              })}
            </p>
          )}
          {chatAvailable && (
            <button type="button" className="fear-greed__ask" onClick={() => openAiChat(t("How is the market doing right now?"))}>
              {t("Ask the AI assistant")}
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
