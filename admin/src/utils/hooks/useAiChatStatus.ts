import { useQuery } from "@tanstack/react-query"
import { getAiChatStatus } from "@/utils/api/aiChatService.ts"
import type { AiChatStatus } from "@/utils/types/aiChat.ts"

/** Stav AI asistenta - sdílený všemi podstránkami (Přehled, Obsah webu, Historie). */
export const AI_CHAT_STATUS_KEY = ["admin", "aiChat", "status"]

export const useAiChatStatus = () =>
  useQuery<AiChatStatus>({
    queryKey: AI_CHAT_STATUS_KEY,
    queryFn: getAiChatStatus,
    staleTime: 0,
  })
