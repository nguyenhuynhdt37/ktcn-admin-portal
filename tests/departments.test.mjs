import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { isLeadershipUnit } from '../src/features/departments/utils.ts'

test('only the leadership unit gets the mission and vision fields', () => {
  assert.equal(isLeadershipUnit('ban-lanh-dao-vien'), true)
  assert.equal(isLeadershipUnit('khoa-cong-nghe-thong-tin'), false)
  assert.equal(isLeadershipUnit(''), false)
  assert.equal(isLeadershipUnit(undefined), false)
})

test('history and research are kept on save but are no longer separate editors', () => {
  const form = readFileSync(
    new URL('../src/features/departments/components/DepartmentForm.tsx', import.meta.url), 'utf8',
  )
  for (const key of ['history', 'research_overview']) {
    assert.doesNotMatch(form, new RegExp(`name="translations\\.(vi|en)\\.${key}"`))
    assert.match(form, new RegExp(`${key}: values\\.translations\\[lang\\]\\.${key}`))
    assert.match(form, new RegExp(`${key}: detail\\.translations\\?\\.vi\\?\\.${key}`))
  }
})
