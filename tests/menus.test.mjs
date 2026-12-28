import assert from 'node:assert/strict'
import { test } from 'node:test'
import { missingDefaultMenus } from '../src/features/menus/utils/defaultMenus.ts'
import { editableMenus, footerMenuInUse, menuTargetWarning } from '../src/features/menus/utils/menuDisplay.ts'

test('only the menus the website still lacks are offered for creation', () => {
  const codes = (menus) => missingDefaultMenus(menus).map((menu) => menu.code)
  assert.deepEqual(codes([]), ['header', 'footer'])
  // Lần tạo trước hỏng giữa chừng: vẫn tạo tiếp được phần còn thiếu
  assert.deepEqual(codes([{ code: 'header' }]), ['footer'])
  assert.deepEqual(codes([{ code: 'header' }, { code: 'footer' }, { code: 'sidebar' }]), [])
})

test('menus the website does not show are left out of the picker', () => {
  const menus = ['header', 'footer', 'sidebar', 'menu_khac'].map((code) => ({ code }))
  const codes = (showFooter) => editableMenus(menus, showFooter).map((menu) => menu.code)
  assert.deepEqual(codes(false), ['header'])
  assert.deepEqual(codes(true), ['header', 'footer'])
})

test('the footer menu counts as used only when a links block reads it', () => {
  const layout = (block) => ({ rows: [{ zones: [{ blocks: [block] }] }] })
  const used = layout({ type: 'links', source: 'footer_menu' })
  assert.equal(footerMenuInUse(null, null), false)
  assert.equal(footerMenuInUse(layout({ type: 'links', source: 'useful_links' }), null), false)
  assert.equal(footerMenuInUse(layout({ type: 'text', source: 'footer_menu' })), false)
  assert.equal(footerMenuInUse(null, used), true)
  assert.equal(footerMenuInUse(used, null), true)
})

test('a published or active target shows no warning', () => {
  for (const status of ['PUBLISHED', 'ACTIVE', null, undefined]) assert.equal(menuTargetWarning(status), null)
  assert.equal(menuTargetWarning('INACTIVE'), 'Đích đang tắt')
  assert.equal(menuTargetWarning('ARCHIVED'), 'Bài đã lưu trữ')
  assert.equal(menuTargetWarning('LA'), 'LA')
})

test('menu cảnh báo khi đích là bản nháp, bài hết hạn hoặc danh mục đang ẩn', () => {
  for (const status of ['DRAFT', 'EXPIRED', 'HIDDEN']) {
    assert.notEqual(menuTargetWarning(status), null)
    assert.notEqual(menuTargetWarning(status), status)
  }
})
