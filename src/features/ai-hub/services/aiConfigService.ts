import { httpClient } from '@/services/http/client'
import type {
  AIConfig,
  AIConnection,
  ConfigurableTask,
  ConnectionDraft,
  ConnectionPayload,
  ConnectionTestResult,
  ModelPrice,
  TaskSettingPayload,
} from '../types'

// Mô hình suy luận có thể trả lời chậm; backend tự dừng sau 120 giây.
const CALL_TIMEOUT = 130_000

/** Chỉ superadmin gọi được các API này. */
export const aiConfigService = {
  getConfig: async () => (await httpClient.get<AIConfig>('/ai-hub/config')).data,

  createConnection: async (payload: ConnectionPayload) =>
    (await httpClient.post<AIConnection>('/ai-hub/connections', payload)).data,

  updateConnection: async (id: string, payload: ConnectionPayload) =>
    (await httpClient.patch<AIConnection>(`/ai-hub/connections/${id}`, payload)).data,

  deleteConnection: async (id: string) => {
    await httpClient.delete(`/ai-hub/connections/${id}`)
  },

  testDraft: async (payload: ConnectionDraft & { model: string }) =>
    (
      await httpClient.post<ConnectionTestResult>('/ai-hub/connections/test', payload, {
        timeout: CALL_TIMEOUT,
      })
    ).data,

  testConnection: async (id: string, model: string) =>
    (
      await httpClient.post<ConnectionTestResult>(
        `/ai-hub/connections/${id}/test`,
        { model },
        { timeout: CALL_TIMEOUT }
      )
    ).data,

  listDraftModels: async (payload: ConnectionDraft) =>
    (await httpClient.post<{ models: string[] }>('/ai-hub/connections/models', payload)).data.models,

  listModels: async (id: string) =>
    (await httpClient.get<{ models: string[] }>(`/ai-hub/connections/${id}/models`)).data.models,

  saveTask: async (task: ConfigurableTask, payload: TaskSettingPayload) =>
    (await httpClient.put<AIConfig>(`/ai-hub/tasks/${task}`, payload)).data,

  resetTask: async (task: ConfigurableTask) =>
    (await httpClient.delete<AIConfig>(`/ai-hub/tasks/${task}`)).data,

  testTask: async (task: ConfigurableTask, payload: TaskSettingPayload) =>
    (
      await httpClient.post<ConnectionTestResult>(`/ai-hub/tasks/${task}/test`, payload, {
        timeout: CALL_TIMEOUT,
      })
    ).data,

  getPrices: async () => (await httpClient.get<ModelPrice[]>('/ai-hub/prices')).data,

  savePrice: async (
    payload: Pick<ModelPrice, 'price_scope' | 'model' | 'input_per_1m' | 'output_per_1m'>
  ) => (await httpClient.put<ModelPrice[]>('/ai-hub/prices', payload)).data,
}
