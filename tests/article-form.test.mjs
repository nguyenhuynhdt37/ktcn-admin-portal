import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import {
  extractInitialArticleState,
  tabWithErrors,
  validateArticleForm,
} from '../src/features/articles/utils/articleFormHelpers.ts'
import { generateSeoTitle } from '../src/shared/utils/seo.ts'

const title = 'Thông báo lịch bảo vệ đồ án tốt nghiệp đợt 1 năm 2027 cho sinh viên các ngành kỹ thuật'
const article = (seoTitle) => ({ translations: { vi: { title, seo_title: seoTitle } } })

test('automatic SEO title keeps the whole article title', () => {
  assert.equal(generateSeoTitle(`  ${title} `), title)
  assert.equal(generateSeoTitle('   '), '')
})

test('SEO titles cut by earlier versions are restored when an article is opened', () => {
  for (const length of [7, 14]) {
    const state = extractInitialArticleState(article(title.slice(0, length)))
    assert.equal(state.values.viSeoTitle, title)
    assert.equal(state.isViSeoTitleOverridden, false)
  }
})

test('SEO titles written by hand are kept', () => {
  for (const custom of ['Lịch bảo vệ đồ án 2027', 'Thông báo lịch bảo vệ đồ án']) {
    const state = extractInitialArticleState(article(custom))
    assert.equal(state.values.viSeoTitle, custom)
    assert.equal(state.isViSeoTitleOverridden, true)
  }
})

test('missing English title is reported and its tab is opened', () => {
  const { errors, messages } = validateArticleForm({
    viTitle: title, viContent: '<p>Nội dung</p>', enTitle: '', enContent: '<p>Content</p>',
    categoryId: '1', status: 'PUBLISHED', publishAt: '', expireAt: '',
  })
  assert.deepEqual(messages, ['Tiêu đề bài viết Tiếng Anh không được để trống'])
  assert.equal(tabWithErrors(errors, 'vi'), 'en')
  assert.equal(tabWithErrors({ vi: {}, en: {} }, 'en'), 'en')
  assert.equal(tabWithErrors({ categoryId: 'x' }, 'vi'), 'vi')
})

test('the browser does not silently block the article form', () => {
  // Ô tiếng Anh nằm trong tab đang ẩn nên trình duyệt không hiện được thông báo của nó.
  const source = readFileSync(new URL('../src/features/articles/components/ArticleForm.tsx', import.meta.url), 'utf8')
  assert.match(source, /<form noValidate /)
})
