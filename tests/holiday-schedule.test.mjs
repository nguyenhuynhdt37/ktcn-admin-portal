import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  siteSettingsSchema,
  toSettingsFormDefaults,
} from '../src/features/appearance/tabs/settingsFormSchema.ts'

const defaults = toSettingsFormDefaults({})
const schema = siteSettingsSchema.shape.special_effect
test('scheduled effects require valid real calendar dates or automatic holidays', () => {
  for (const fields of [
    {},
    { start_date: '2026-02-31' },
    { start_date: '20261201' },
    { start_date: '2026-12-24', end_date: '2026-12-20' },
  ])
    assert.equal(
      schema.safeParse({ ...defaults.special_effect, mode: 'scheduled', ...fields }).success,
      false
    )
  assert.equal(
    schema.safeParse({ ...defaults.special_effect, mode: 'scheduled', auto_holiday: true }).success,
    true
  )
})
