import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'

const read = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8')

test('thao tác hàng loạt gọi đúng phương thức PUT của API', () => {
  const service = read('features/articles/services/articleService.ts')
  assert.match(service, /httpClient\.put<BulkStatusResponse>\('\/admin\/articles\/bulk-status'/)
})

test('trang bản nháp dùng danh sách bài viết thật, thùng rác không lọc bỏ bản nháp', () => {
  assert.equal(existsSync(new URL('../src/features/articles/pages/ArticleDraftsPage.tsx', import.meta.url)), false)
  assert.match(read('app/router/index.tsx'), /to="\/articles\?is_draft=true/)
  assert.match(read('features/articles/pages/ArticlesPage.tsx'), /is_draft = deleted \? null :/)
})

test('trang Giảng viên mặc định xem hết phạm vi được quản lý và đếm đúng tổng', () => {
  const page = read('features/teachers/pages/TeachersPage.tsx')
  assert.match(page, /selectedDeptId \|\| onlyDeptId \|\| 'all'/)
  assert.match(page, /totalCount=\{staffData\.total\}/)
  assert.match(read('features/positions/pages/PositionsPage.tsx'), /totalCount=\{positionData\.total\}/)
})
