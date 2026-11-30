import { api } from "@/utils/api/axiosInstance.ts"
import type {
  DataValidationParams,
  DataValidationResponse,
  ErrorLogParams,
  ErrorLogResponse,
  SaveRecipientsResponse,
  ServerInfoResponse,
  TestValidationEmailResponse,
} from "@/utils/types/server.ts"

export const getServerInfo = async (): Promise<ServerInfoResponse> => {
  const res = await api.get<ServerInfoResponse>("server/get_info.php")
  return res.data
}

export const getErrorLog = async (
  params: ErrorLogParams = {}
): Promise<ErrorLogResponse> => {
  const res = await api.get<ErrorLogResponse>("server/get_error_log.php", {
    params: {
      limit: params.limit ?? 200,
      level: params.level ?? "all",
      // Prázdný filtr se neposílá, ať se requesty dají cachovat podle URL.
      ...(params.search ? { search: params.search } : {}),
      order: params.order ?? "desc",
    },
  })
  return res.data
}

export const clearErrorLog = async (): Promise<{ message: string }> => {
  const res = await api.post<{ message: string }>("server/clear_error_log.php")
  return res.data
}

export const getDataValidation = async (
  params: DataValidationParams = {}
): Promise<DataValidationResponse> => {
  const res = await api.get<DataValidationResponse>(
    "server/get_data_validation.php",
    { params: { days: params.days ?? 30, status: params.status ?? "all" } }
  )
  return res.data
}

export const saveDataValidationRecipients = async (
  recipients: string[]
): Promise<SaveRecipientsResponse> => {
  const res = await api.post<SaveRecipientsResponse>(
    "server/save_data_validation_recipients.php",
    { recipients }
  )
  return res.data
}

export const testDataValidationEmail = async (
  recipient?: string
): Promise<TestValidationEmailResponse> => {
  const res = await api.post<TestValidationEmailResponse>(
    "server/test_data_validation_email.php",
    recipient ? { recipient } : {}
  )
  return res.data
}
