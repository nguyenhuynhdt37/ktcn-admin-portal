import { httpClient } from '@/services/http/client'
import type {
  AISettings,
  AIPlaygroundRequest,
  AIPlaygroundResponse,
  AILogListResponse,
  AISpendResponse,
  AIEmbeddingPlaygroundRequest,
  AIEmbeddingPlaygroundResponse,
  SpendPeriod,
} from '../types'

export type AIModelType = 'chat' | 'embedding'

export interface AILogFilters {
  page: number
  pageSize?: number
  model?: string
  status?: string
  task?: string
  user_id?: string
  /** Chỉ cuộc gọi không gắn tài khoản, ví dụ khách dùng chatbot */
  system_only?: boolean
  model_type: AIModelType
}

export const aiHubService = {
  getAISettings: async (): Promise<AISettings> => {
    const response = await httpClient.get<AISettings>('/ai-hub/models')
    return response.data
  },

  getAILogs: async ({ page, pageSize = 10, ...filters }: AILogFilters): Promise<AILogListResponse> => {
    const response = await httpClient.get<AILogListResponse>('/ai-hub/logs', {
      params: { page, page_size: pageSize, ...filters },
    })
    return response.data
  },

  getAISpend: async (period: SpendPeriod, modelType: AIModelType): Promise<AISpendResponse> => {
    const response = await httpClient.get<AISpendResponse>('/ai-hub/spend', {
      params: { period, model_type: modelType },
    })
    return response.data
  },

  callPlayground: async (payload: AIPlaygroundRequest): Promise<AIPlaygroundResponse> => {
    const response = await httpClient.post<AIPlaygroundResponse>('/ai-hub/playground', payload, { timeout: 130000 })
    return response.data
  },

  callEmbeddingPlayground: async (
    payload: AIEmbeddingPlaygroundRequest
  ): Promise<AIEmbeddingPlaygroundResponse> => {
    const response = await httpClient.post<AIEmbeddingPlaygroundResponse>(
      '/ai-hub/embedding-playground',
      payload,
      { timeout: 60000 }
    )
    return response.data
  },
}
export default aiHubService
