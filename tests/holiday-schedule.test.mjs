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

test('theme decoration images survive form defaults independently and may be cleared', () => {
  const images = {
    tet: 'images/spring.png',
    noel: 'images/tree.webp',
    teachers_day: null,
    celebration: 'images/anniversary.svg',
  }
  const value = toSettingsFormDefaults({
    special_effect: { ...defaults.special_effect, logo_decorations: images },
  })
  assert.deepEqual(value.special_effect.logo_decorations, images)
  assert.deepEqual(toSettingsFormDefaults({}).special_effect.logo_decorations, {})
  const parsed = schema.parse({
    ...defaults.special_effect,
    logo_decorations: { tet: '  images/spring.png  ', noel: '' },
  })
  assert.deepEqual(parsed.logo_decorations, { tet: 'images/spring.png', noel: null })
})

test('decoration configuration rejects unknown themes and unsafe object keys', () => {
  assert.equal(
    schema.safeParse({
      ...defaults.special_effect,
      logo_decorations: { unexpected: 'images/logo.png' },
    }).success,
    false
  )
  for (const value of [
    'https://evil.test/logo.png',
    '//evil.test/logo.png',
    'data:image/svg+xml,x',
    '../logo.png',
    'images/../logo.png',
    'images/a".png',
    'images/a\n.png',
    '\tfiles/logo.png',
    'files/logo.png\n',
    'files//logo.png',
    'files/logo%20.png',
    'files/logo(1).png',
    'files/a b.png',
    'a'.repeat(513),
  ]) {
    assert.equal(
      schema.safeParse({ ...defaults.special_effect, logo_decorations: { tet: value } }).success,
      false,
      value
    )
  }
  assert.equal(schema.safeParse({ ...defaults.special_effect }).success, true)
})
