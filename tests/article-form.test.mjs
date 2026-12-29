import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import {
  buildArticlePayload,
  canHideArticle,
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

test('saving a hidden article keeps it hidden', () => {
  const { values } = extractInitialArticleState({ ...article(title), status: 'ARCHIVED', is_draft: false })
  assert.equal(values.status, 'ARCHIVED')
  const payload = buildArticlePayload(values, { isDraft: false, formattedPublishAt: null, formattedExpireAt: null })
  assert.equal(payload.status, 'ARCHIVED')
})

test('new articles, drafts and published articles can be hidden, scheduled ones cannot', () => {
  assert.equal(canHideArticle(undefined), true)
  assert.equal(canHideArticle({ status: 'PUBLISHED', is_draft: false }), true)
  assert.equal(canHideArticle({ status: 'ARCHIVED', is_draft: false }), true)
  assert.equal(canHideArticle({ status: 'PUBLISHED', is_draft: true }), true)
  // Ẩn bài lên lịch sẽ giữ lại giờ hẹn cũ, đăng lại từ danh sách thì bài vẫn chưa hiện.
  assert.equal(canHideArticle({ status: 'SCHEDULED', is_draft: false }), false)
})

test('a draft meant to be hidden does not turn public when reopened', () => {
  const draft = extractInitialArticleState({ ...article(title), status: 'ARCHIVED', is_draft: true })
  assert.equal(draft.values.status, 'ARCHIVED')
})

test('an expired article can still be hidden, but not kept public', () => {
  const check = (status) => validateArticleForm({
    viTitle: title, viContent: '<p>Nội dung</p>', enTitle: 'T', enContent: '<p>Content</p>',
    categoryId: '1', status, publishAt: '', expireAt: '2020-01-01T00:00',
  }).messages.length
  assert.equal(check('ARCHIVED'), 0)
  assert.equal(check('PUBLISHED'), 1)
})
