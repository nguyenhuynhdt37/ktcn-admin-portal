import { z } from 'zod'
import { chromeLayoutSchema } from './schema.ts'
import type { ChromeLayout, ChromeSlot } from './schema.ts'
type SessionStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
const backupSchema = z
  .object({ layout: chromeLayoutSchema, base_revision: z.number().int().min(0) })
  .strict()
export const backupKey = (slot: ChromeSlot) => `ktcn-chrome-unsaved:${slot}`
export function readBackup(slot: ChromeSlot, storage?: SessionStore) {
  try {
    const store = storage ?? window.sessionStorage
    const raw = store.getItem(backupKey(slot))
    if (!raw) return null
    const parsed = backupSchema.safeParse(JSON.parse(raw))
    if (parsed.success && parsed.data.layout.slot === slot) return parsed.data
    store.removeItem(backupKey(slot))
  } catch {
    /* Storage may be disabled; the editor must remain usable. */
  }
  return null
}
export function writeBackup(layout: ChromeLayout, revision: number, storage?: SessionStore) {
  const parsed = backupSchema.safeParse({ layout, base_revision: revision })
  if (!parsed.success) return false
  try {
    ;(storage ?? window.sessionStorage).setItem(backupKey(layout.slot), JSON.stringify(parsed.data))
    return true
  } catch {
    return false
  }
}
export function clearBackup(slot: ChromeSlot, storage?: SessionStore) {
  try {
    ;(storage ?? window.sessionStorage).removeItem(backupKey(slot))
  } catch {
    /* Storage may be disabled. */
  }
}
export function syncBackup(
  layout: ChromeLayout,
  revision: number,
  dirty: boolean,
  recoveryPending: boolean,
  storage?: SessionStore
) {
  if (recoveryPending) return
  // Invalid fields cannot be restored safely; retain the last valid backup.
  if (dirty) writeBackup(layout, revision, storage)
  else clearBackup(layout.slot, storage)
}
