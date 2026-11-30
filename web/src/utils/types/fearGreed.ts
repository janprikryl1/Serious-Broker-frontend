/** Pásma indexu strachu a chamtivosti (CoinMarketCap): 0-19, 20-39, 40-59, 60-79, 80-100. */
export type FearGreedClassification = "extreme_fear" | "fear" | "neutral" | "greed" | "extreme_greed";

export type FearGreedBriefItem = {
  title: string;
  text: string;
  source_title: string;
  source_url: string;
  date: string | null;
};

/** Denní přehled trhu od AI v jednom jazyce. */
export type FearGreedBriefText = {
  summary: string;
  positives: FearGreedBriefItem[];
  negatives: FearGreedBriefItem[];
};

export type FearGreedResponse = {
  index: { date: string; value: number; classification: FearGreedClassification };
  trend: { yesterday: number | null; week: number | null; month: number | null };
  history: { date: string; value: number }[];
  brief: { date: string; generatedAt: string; cs: FearGreedBriefText; en: FearGreedBriefText } | null;
  /** Dnešní přehled ještě není - zavolat znovu s `brief=1` (první návštěvník dne ho vygeneruje). */
  briefPending: boolean;
  coin: {
    label: string;
    price: number;
    currency: string;
    change24h: number | null;
    change30d: number | null;
    asOf: string;
  } | null;
};
