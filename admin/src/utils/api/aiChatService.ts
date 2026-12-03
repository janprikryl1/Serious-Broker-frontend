import axios from "axios"
import { api } from "@/utils/api/axiosInstance.ts"
import type {
  AiChatConversationDetail,
  AiChatConversationList,
  AiChatCrawledPage,
  AiChatEffort,
  AiChatHistory,
  AiChatMarketBrief,
  AiChatMarketBriefStatus,
  AiChatMarketBriefTexts,
  AiChatMarketFeed,
  AiChatMarketFeedCheck,
  AiChatModels,
  AiChatSettingsResponse,
  AiChatPurgeResponse,
  AiChatReindexResponse,
  AiChatStatus,
} from "@/utils/types/aiChat.ts"

export const getAiChatStatus = async (): Promise<AiChatStatus> => {
  const res = await api.get<AiChatStatus>("ai_chat/admin/status.php")
  return res.data
}

/**
 * Přeindexuje obsah pro AI asistenta. Bez `pages` jen znovu sestaví prompt z indexu;
 * s `pages` i veřejné stránky prošlé v prohlížeči (`replace` smaže stránky,
 * které v tomto průchodu chybí).
 */
export const reindexAiChat = async (
  pages?: AiChatCrawledPage[],
  replace = false
): Promise<AiChatReindexResponse> => {
  const res = await api.post<AiChatReindexResponse>(
    "ai_chat/admin/reindex.php",
    pages ? { pages, replace } : {}
  )
  return res.data
}

export const purgeAiChatConversations =
  async (): Promise<AiChatPurgeResponse> => {
    const res = await api.post<AiChatPurgeResponse>("ai_chat/admin/purge.php")
    return res.data
  }

export const getAiChatModels = async (): Promise<AiChatModels> => {
  const res = await api.get<AiChatModels>("ai_chat/admin/models.php")
  return res.data
}

/**
 * Otestuje (a bez `testOnly` i uloží) model a effort. `null` = vrátit na
 * hodnotu z .env. Neúspěšný test vrací backend jako 422 - tady ho vracíme jako
 * běžnou odpověď, ať stránka ukáže chybu modelu.
 */
export const saveAiChatSettings = async (settings: {
  model: string | null
  effort: AiChatEffort | null
  testOnly?: boolean
}): Promise<AiChatSettingsResponse> => {
  try {
    const res = await api.post<AiChatSettingsResponse>(
      "ai_chat/admin/settings.php",
      settings
    )
    return res.data
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 422) {
      return error.response.data as AiChatSettingsResponse
    }
    throw error
  }
}

export const saveAiChatLimits = async (limits: {
  rateLimitPerHour: number
  rateLimitPerDay: number
  maxToolRounds: number
  retentionDays: number
}): Promise<AiChatSettingsResponse> => {
  const res = await api.post<AiChatSettingsResponse>("ai_chat/admin/settings.php", { limits })
  return res.data
}

export const getAiChatHistory = async (
  days: number
): Promise<AiChatHistory> => {
  const res = await api.get<AiChatHistory>("ai_chat/admin/history.php", {
    params: { days },
  })
  return res.data
}

export const getAiChatConversations = async (
  page: number,
  search: string
): Promise<AiChatConversationList> => {
  const res = await api.get<AiChatConversationList>(
    "ai_chat/admin/history.php",
    { params: { conversations: 1, page, ...(search ? { search } : {}) } }
  )
  return res.data
}

export const getAiChatConversation = async (
  id: string
): Promise<AiChatConversationDetail> => {
  const res = await api.get<AiChatConversationDetail>(
    "ai_chat/admin/history.php",
    { params: { conversation: id } }
  )
  return res.data
}

export const getAiChatMarketBrief = async (): Promise<AiChatMarketBriefStatus> => {
  const res = await api.get<AiChatMarketBriefStatus>("ai_chat/admin/market_brief.php")
  return res.data
}

/** Vygeneruje dnešní přehled trhu znovu (model běží zhruba 10–30 s). */
export const refreshAiChatMarketBrief = async (): Promise<{ brief: AiChatMarketBrief; message: string }> => {
  const res = await api.post<{ brief: AiChatMarketBrief; message: string }>(
    "ai_chat/admin/market_brief.php",
    {},
    { timeout: 150000 }
  )
  return res.data
}

/** Uloží ruční úpravy dnešního přehledu (obě jazykové verze). */
export const saveAiChatMarketBrief = async (brief: {
  cs: AiChatMarketBriefTexts
  en: AiChatMarketBriefTexts
}): Promise<{ brief: AiChatMarketBrief; message: string }> => {
  const res = await api.post<{ brief: AiChatMarketBrief; message: string }>(
    "ai_chat/admin/market_brief.php",
    { action: "saveBrief", brief }
  )
  return res.data
}

/** Uloží RSS zdroje přehledu (null = výchozí) a vrátí, co který zdroj teď vrací. */
export const saveAiChatMarketFeeds = async (
  feeds: AiChatMarketFeed[] | null
): Promise<{
  feeds: AiChatMarketFeed[]
  feedsCustom: boolean
  check: AiChatMarketFeedCheck[]
  message: string
}> => {
  const res = await api.post(
    "ai_chat/admin/market_brief.php",
    { action: "saveFeeds", feeds },
    { timeout: 60000 }
  )
  return res.data
}
