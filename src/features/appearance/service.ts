import { httpClient } from '@/services/http/client'
import { chromeStateSchema } from './types'
import type { ChromeLayout, ChromeSlot } from './types'
const url = (slot: ChromeSlot) => `/admin/settings/chrome/${slot}`
export const chromeService = {
  async get(slot: ChromeSlot) {
    return chromeStateSchema.parse((await httpClient.get(url(slot))).data)
  },
  async save(slot: ChromeSlot, revision: number, layout: ChromeLayout) {
    return chromeStateSchema.parse(
      (await httpClient.put(`${url(slot)}/draft`, { expected_revision: revision, layout })).data
    )
  },
  async publish(slot: ChromeSlot, revision: number) {
    return chromeStateSchema.parse(
      (await httpClient.post(`${url(slot)}/publish`, { expected_revision: revision })).data
    )
  },
  async unpublish(slot: ChromeSlot, revision: number) {
    return chromeStateSchema.parse(
      (await httpClient.post(`${url(slot)}/unpublish`, { expected_revision: revision })).data
    )
  },
  async restore(slot: ChromeSlot, revision: number, version: number) {
    return chromeStateSchema.parse(
      (await httpClient.post(`${url(slot)}/restore`, { expected_revision: revision, version })).data
    )
  },
}
export function chromeError(error: unknown) {
  return (
    error as {
      response?: { status?: number; data?: { error?: { code?: string; message?: string } } }
    }
  )?.response
}
