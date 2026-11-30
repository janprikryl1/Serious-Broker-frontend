import type { TFunction } from "i18next";
import { matchPath } from "react-router-dom";
import { routes } from "../../utils/constants";

/** Stránka (vzor cesty) -> nabízené dotazy. Params jsou parametry z cesty (ticker, název indexu…). */
type SuggestionRule = {
  path: string;
  /** Jen pro přihlášené (stránky profilu). */
  signedIn?: boolean;
  suggestions: (t: TFunction, params: Record<string, string>, signedIn: boolean) => string[];
};

const decode = (value: string | undefined) => {
  try {
    return decodeURIComponent(value ?? "");
  } catch {
    return value ?? "";
  }
};

/**
 * Nabízené dotazy podle stránky. Na stránkách kryptoměny, indexu, portfolia
 * apod. se ptají přímo na to, co uživatel vidí (vývoj za rok / měsíc / týden,
 * aktuality, složení…); jinde zůstávají obecné. První shoda vyhrává, proto
 * jsou konkrétní cesty před obecnějšími.
 */
const RULES: SuggestionRule[] = [
  {
    path: routes.graphsRecommendationDetail,
    suggestions: (t, { asset_label }, signedIn) => {
      const coin = decode(asset_label).toUpperCase();
      return [
        t("How has {{coin}} developed over the last year, month and week, and what is the latest news?", { coin }),
        t("What is the latest news about {{coin}}?", { coin }),
        t("When is historically the best time to buy {{coin}}?", { coin }),
        ...(signedIn ? [t("Add {{coin}} to my watchlist", { coin })] : []),
      ];
    },
  },
  {
    path: routes.recommendation,
    suggestions: (t) => [
      t("Which coins are at the top of this ranking and why?"),
      t("How has Bitcoin developed over the last year and month?"),
      t("What does the position in this ranking mean?"),
    ],
  },
  {
    path: routes.assetGraph,
    suggestions: (t, { name }, signedIn) => {
      const index = decode(name);
      return [
        t("How has the {{index}} index performed over the last year and month?", { index }),
        t("Which coins does {{index}} consist of?", { index }),
        t("What is the latest news about the coins in {{index}}?", { index }),
        ...(signedIn ? [t("Add the {{index}} index to my watchlist", { index })] : []),
      ];
    },
  },
  {
    path: routes.assets,
    suggestions: (t) => [
      t("Which indices performed best over the last month?"),
      t("What is the difference between an index and a portfolio?"),
      t("How has Bitcoin developed over the last year and month?"),
    ],
  },
  {
    path: routes.cryptocurrenciesList,
    suggestions: (t) => [
      t("How have Bitcoin and Ethereum developed over the last month?"),
      t("What is the latest news on the crypto market?"),
      t("What does market capitalization mean?"),
    ],
  },
  {
    path: routes.BTFD,
    suggestions: (t) => [
      t("How does the BTFD strategy work?"),
      t("What is the difference between BTFD and DCA?"),
      t("How far is Bitcoin from its all-time high right now?"),
    ],
  },
  {
    path: routes.cryptoCalculator,
    suggestions: (t) => [
      t("How has Bitcoin developed over the last year?"),
      t("How does the calculator compute the return?"),
      t("What is DCA?"),
    ],
  },
  {
    path: routes.article,
    suggestions: (t) => [t("Summarize this article"), t("Explain the main terms from this article"), t("Recommend a similar article")],
  },
  {
    path: routes.articles,
    suggestions: (t) => [
      t("Recommend an article for beginners"),
      t("Which articles explain investment strategies?"),
      t("What is the latest news on the crypto market?"),
    ],
  },
  {
    path: routes.dictionary,
    suggestions: (t) => [t("What does HODL mean?"), t("Explain the difference between a bull and a bear market"), t("What is DCA?")],
  },
  // Profil (jen pro přihlášené)
  {
    path: routes.profile.myPortfolioDetails,
    signedIn: true,
    suggestions: (t) => [
      t("How has this portfolio developed?"),
      t("What is the latest news about the coins in this portfolio?"),
      t("Which coin in this portfolio did best over the last month?"),
    ],
  },
  {
    path: routes.profile.myPortfolio,
    signedIn: true,
    suggestions: (t) => [
      t("Summarize my portfolio"),
      t("How have my portfolios developed?"),
      t("What is the latest news about the coins in my portfolios?"),
      t("Help me create a new portfolio"),
    ],
  },
  {
    path: routes.profile.myInvestmentPlans,
    signedIn: true,
    suggestions: (t) => [
      t("When is my next planned purchase?"),
      t("How much have I invested according to my plans so far?"),
      t("Help me create a new investment plan"),
    ],
  },
  {
    path: routes.profile.myTrafficLights,
    signedIn: true,
    suggestions: (t) => [
      t("How do market traffic lights work?"),
      t("Create a traffic light: when the price drops by 10 %, buy 20 % more"),
      t("Which of my plans use traffic lights?"),
    ],
  },
  {
    path: routes.profile.myWatchList,
    signedIn: true,
    suggestions: (t) => [
      t("How have the coins on my watchlist developed over the last month?"),
      t("What is the latest news about my watchlist?"),
      t("Remove an item from my watchlist"),
    ],
  },
  {
    path: routes.profile.dashboard,
    signedIn: true,
    suggestions: (t) => [t("Summarize my account"), t("How are my investments doing?"), t("When is my next planned purchase?")],
  },
  {
    path: routes.profile.achievements,
    signedIn: true,
    suggestions: (t) => [t("Which achievements do I have?"), t("Mark my achievements as read")],
  },
];

/** Nabízené dotazy pro aktuální stránku (prázdný chat). */
export const getAiChatSuggestions = (pathname: string, t: TFunction, signedIn: boolean): string[] => {
  for (const rule of RULES) {
    if (rule.signedIn && !signedIn) continue;
    const match = matchPath({ path: rule.path, end: true }, pathname);
    if (match) {
      return rule.suggestions(t, (match.params ?? {}) as Record<string, string>, signedIn);
    }
  }
  return [
    t("What am I looking at on this page?"),
    t("How is the market doing right now?"),
    t("Which coins does Serious Broker recommend right now?"),
    t("How has Bitcoin developed over the last year and month, and what is the latest news?"),
    ...(signedIn ? [t("Summarize my portfolio")] : []),
  ];
};
