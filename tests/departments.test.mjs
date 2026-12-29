import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isLeadershipUnit } from '../src/features/departments/utils.ts'

test('only the leadership unit gets the mission and vision fields', () => {
  assert.equal(isLeadershipUnit('ban-lanh-dao-vien'), true)
  assert.equal(isLeadershipUnit('khoa-cong-nghe-thong-tin'), false)
  assert.equal(isLeadershipUnit(''), false)
  assert.equal(isLeadershipUnit(undefined), false)
})
