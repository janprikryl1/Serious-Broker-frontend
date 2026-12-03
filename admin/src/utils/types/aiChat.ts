/** Index obsahuje jen stránky webu - články a slovník čte asistent živě z databáze. */
export type AiChatPageSource = "crawl"

export type AiChatIndexedPage = {
  url: string
  title: string
  source: AiChatPageSource
  language: string | null
  chars: number
  updated_at: string
}

export type AiChatStatus = {
  generatedAt: string
  config: {
    enabled: boolean
    apiKeyConfigured: boolean
    model: string
    defaultModel: string
    modelOverridden: boolean
    effort: string
    maxToolRounds: number
    rateLimitPerHour: number
    rateLimitPerDay: number
    retentionDays: number
    sitePromptMaxTokens: number
  }
  /** false = migrace docs/migrations/2026-11-30_ai_chat.sql ještě neproběhla */
  tablesExist: boolean
  /** Veřejné stránky, které se procházejí při přeindexování webu */
  crawlPaths: string[]
  index: {
    total: number
    bySource: Record<AiChatPageSource, number>
    lastIndexedAt: string | null
    pages: AiChatIndexedPage[]
  } | null
  prompt: {
    embedded: boolean
    estimatedTokens: number
    builtAt: string | null
  }
  usage: {
    conversations: number
    questions24h: number
    questions7d: number
    questions30d: number
    signedInQuestions30d: number
    tokens30d: {
      input: number
      output: number
      cacheRead: number
      cacheCreation: number
    }
    tools30d: { name: string; calls: number }[]
    oldestConversation: string | null
  } | null
}

/** Stránka vykreslená v prohlížeči admina, posílaná do indexu */
export type AiChatCrawledPage = {
  url: string
  title: string
  content: string
  language: string
}

export type AiChatCrawlProgress = {
  path: string
  state: "pending" | "running" | "ok" | "skipped"
  detail?: string
}

export type AiChatReindexResponse = {
  status: "success"
  crawl?: { imported: number; skipped: string[]; removed: number }
  prompt: { pages: number; estimated_tokens: number; embedded: boolean }
}

export type AiChatPurgeResponse = {
  status: "success"
  deleted: number
  retentionDays: number
  message: string
}

export type AiChatEffort = "low" | "medium" | "high"

/** USD za milion tokenů (orientační ceník v kódu backendu) */
export type AiChatModelPrice = {
  input: number
  output: number
  cacheRead: number
  cacheWrite: number
}

export type AiChatModelOption = {
  id: string
  display_name: string
  created_at: string | null
  max_input_tokens: number | null
  price: AiChatModelPrice | null
}

export type AiChatModels = {
  model: string
  effort: AiChatEffort
  defaultModel: string
  overridden: boolean
  price: AiChatModelPrice | null
  /** Zvolený model přestal fungovat a chat přepnul na výchozí z .env */
  fallback: { model: string; error: string; at: string } | null
  available: AiChatModelOption[]
  availableError: string | null
}

export type AiChatModelTest = {
  ok: boolean
  model: string
  ms: number
  answer?: string
  error?: string
}

export type AiChatSettingsResponse = {
  status: "success" | "error"
  saved: boolean
  test?: AiChatModelTest
  message?: string
}

export type AiChatDailyUsage = {
  day: string
  questions: number
  answers: number
  unanswered: number
  signedIn: number
  input: number
  output: number
  cacheRead: number
  cacheWrite: number
  cost: number
}

export type AiChatHistory = {
  days: number
  daily: AiChatDailyUsage[]
  totals: Omit<AiChatDailyUsage, "day" | "unanswered"> & {
    costComplete: boolean
  }
  models: { model: string; answers: number }[]
  tools: { name: string; description: string; calls: number }[]
}

export type AiChatConversationSummary = {
  id: string
  created_at: string
  updated_at: string
  signed_in: boolean
  messages: number
  first_question: string | null
  page_url: string | null
}

export type AiChatConversationList = {
  conversations: AiChatConversationSummary[]
  total: number
  page: number
  pageSize: number
}

export type AiChatConversationMessage = {
  role: "user" | "assistant"
  content: string
  tools_used: string[]
  model: string | null
  page_url: string | null
  input_tokens: number | null
  output_tokens: number | null
  cache_read_tokens: number | null
  cache_creation_tokens: number | null
  cost: number | null
  created_at: string
}

export type AiChatConversationDetail = {
  id: string
  created_at: string
  updated_at: string
  signed_in: boolean
  messages: AiChatConversationMessage[]
}

/** Bod denního přehledu trhu (co může náladu zlepšit / zhoršit). */
export type AiChatMarketBriefItem = {
  title: string
  text: string
  source_title: string
  source_url: string
  date: string | null
}

/** Jedna jazyková verze přehledu. */
export type AiChatMarketBriefTexts = {
  summary: string
  positives: AiChatMarketBriefItem[]
  negatives: AiChatMarketBriefItem[]
}

/** Denní přehled trhu ke kartě Fear & Greed (ai_chat/cache/market_brief.json). */
export type AiChatMarketBrief = {
  date: string
  generated_at: string
  model: string
  index: { date: string; value: number; classification: string }
  brief: { cs: AiChatMarketBriefTexts; en: AiChatMarketBriefTexts }
  usage: {
    input: number
    output: number
    cache_read: number
    cache_write: number
    web_searches: number
    /** Kolik článků z RSS model dostal (přehledy generované s hledáním na webu ho nemají). */
    news_articles?: number
  }
  cost: number | null
  /** Vyplněné, když přehled ručně upravil admin. */
  edited_at?: string
  edited_by?: number | null
}

/** RSS zdroj zpráv pro denní přehled. */
export type AiChatMarketFeed = { name: string; url: string }

/** Výsledek zkušebního stažení zdroje po uložení. */
export type AiChatMarketFeedCheck = AiChatMarketFeed & {
  articles: number
  error: string | null
}

export type AiChatMarketBriefStatus = {
  available: boolean
  brief: AiChatMarketBrief | null
  lastFailure: { at: number; error: string } | null
  feeds: AiChatMarketFeed[]
  feedsCustom: boolean
  defaultFeeds: AiChatMarketFeed[]
}
