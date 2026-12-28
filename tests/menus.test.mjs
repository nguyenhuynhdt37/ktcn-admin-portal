import assert from 'node:assert/strict'
import { test } from 'node:test'
import { missingDefaultMenus } from '../src/features/menus/utils/defaultMenus.ts'

test('only the menus the website still lacks are offered for creation', () => {
  const codes = (menus) => missingDefaultMenus(menus).map((menu) => menu.code)
  assert.deepEqual(codes([]), ['header', 'footer'])
  // Lần tạo trước hỏng giữa chừng: vẫn tạo tiếp được phần còn thiếu
  assert.deepEqual(codes([{ code: 'header' }]), ['footer'])
  assert.deepEqual(codes([{ code: 'header' }, { code: 'footer' }, { code: 'sidebar' }]), [])
})
