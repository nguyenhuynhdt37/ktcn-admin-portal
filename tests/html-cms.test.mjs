import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  detectUnsafeHtmlWarnings,
  formatHtml,
  insertTextAtSelection,
} from '../src/shared/components/cms-editor/htmlUtils.ts'
import {
  hasMeaningfulHtmlContent,
  validateArticleForm,
  isArticleFormDirty,
} from '../src/features/articles/utils/articleFormHelpers.ts'
import {
  createArticleBlock,
  normalizeVideoEmbedUrl,
  parseHtmlToArticleBlocks,
  serializeArticleBlocksToHtml,
} from '../src/shared/components/cms-editor/articleBlocks.ts'
import { sanitizeLayoutHtml, sanitizeRichHtml } from '../src/shared/utils/security.ts'

test('formatHtml indents nested layout tags and keeps simple inline text elements compact', () => {
  const formatted = formatHtml('<div><h2>Tiêu đề</h2><p>Đoạn văn</p><section><p>Chi tiết</p></section></div>')
  assert.match(formatted, /^<div>\n  <h2>Tiêu đề<\/h2>\n  <p>Đoạn văn<\/p>\n  <section>\n    <p>Chi tiết<\/p>\n  <\/section>\n<\/div>$/)
})

test('detectUnsafeHtmlWarnings flags scripts, inline styles tags, forms, event handlers and CSS url()', () => {
  const warnings = detectUnsafeHtmlWarnings(
    '<style>a{}</style><script>x()</script><svg></svg><form></form><div onclick="x()" style="background:url(x)"></div><a href="javascript:x()"></a>'
  )
  assert.equal(warnings.length, 7)
  assert.deepEqual(detectUnsafeHtmlWarnings('<section><p>An toàn</p></section>'), [])
})

test('insertTextAtSelection inserts snippet at cursor and computes new caret offset', () => {
  const result = insertTextAtSelection('<header></header>', 8, 8, '{{logo}}')
  assert.equal(result.value, '<header>{{logo}}</header>')
  assert.equal(result.cursor, 16)
})

test('hasMeaningfulHtmlContent accepts media-only HTML articles and rejects empty markup', () => {
  assert.equal(hasMeaningfulHtmlContent('<p>   &nbsp; </p>'), false)
  assert.equal(hasMeaningfulHtmlContent('<p><img src="/uploads/banner.jpg" alt="Banner" /></p>'), true)
  assert.equal(hasMeaningfulHtmlContent('<iframe src="https://www.youtube.com/embed/abc"></iframe>'), true)

  const { errors } = validateArticleForm({
    viTitle: 'Bài viết ảnh',
    viContent: '<figure><img src="/a.jpg" alt="A" /></figure>',
    enTitle: 'Photo post',
    enContent: '<figure><img src="/a.jpg" alt="A" /></figure>',
    categoryId: 'cat-1',
    status: 'PUBLISHED',
    publishAt: '',
    expireAt: '',
  })
  assert.deepEqual(errors, {})
})

test('isArticleFormDirty detects HTML content modifications accurately', () => {
  const base = {
    viTitle: 'Tiêu đề',
    viSlug: 'tieu-de',
    viExcerpt: '',
    viContent: '<p>Cũ</p>',
    viSeoTitle: '',
    viSeoDescription: '',
    viCanonicalUrl: '',
    viRobots: 'index, follow',
    viOgTitle: '',
    viOgDescription: '',
    enTitle: 'Title',
    enSlug: 'title',
    enExcerpt: '',
    enContent: '<p>Old</p>',
    enSeoTitle: '',
    enSeoDescription: '',
    enCanonicalUrl: '',
    enRobots: 'index, follow',
    enOgTitle: '',
    enOgDescription: '',
    categoryId: 'c1',
    tagIds: ['t1'],
    status: 'PUBLISHED',
    publishAt: '',
    expireAt: '',
    thumbnailKey: null,
    coverKey: null,
    isPinned: false,
  }
  assert.equal(isArticleFormDirty(true, base, { ...base }), false)
  assert.equal(isArticleFormDirty(true, base, { ...base, viContent: '<section><p>Mới</p></section>' }), true)
})

test('sanitizeLayoutHtml preserves flexbox/grid layout styles and Google Maps embeds while stripping XSS', () => {
  const clean = sanitizeLayoutHtml(
    '<header style="display:flex;justify-content:space-between;padding:12px 20px;background-color:#860012;position:fixed;background-image:url(https://evil.example)">' +
      '<nav><a href="/tin-tuc">Tin tức</a></nav>' +
      '<iframe src="https://www.google.com/maps/embed?pb=!1m18"></iframe>' +
      '<iframe src="https://www.google.com/search?q=phish"></iframe>' +
      '<script>alert(1)</script>' +
      '</header>'
  )
  assert.match(clean, /display:flex/)
  assert.match(clean, /justify-content:space-between/)
  assert.match(clean, /maps\/embed/)
  assert.doesNotMatch(clean, /position|background-image|evil\.example|<script|google\.com\/search/)
})

test('article block builder round-trips all 11 block types cleanly through sanitizeRichHtml', () => {
  const blocks = [
    { ...createArticleBlock('heading'), level: 3, text: 'Giới thiệu chung', align: 'center' },
    { ...createArticleBlock('paragraph'), text: 'Dòng 1\nDòng 2', align: 'left' },
    {
      ...createArticleBlock('image'),
      src: '/api/v1/portal/media/file/campus.jpg',
      alt: 'Khuôn viên',
      caption: 'Toàn cảnh trường',
      align: 'center',
    },
    { ...createArticleBlock('callout'), tone: 'info', title: 'Thông báo', text: 'Lịch nộp hồ sơ' },
    {
      ...createArticleBlock('columns'),
      columns: [
        { title: 'Ngành CNTT', text: 'Đào tạo kỹ sư' },
        { title: 'Ngành Tự động hóa', text: 'Đào tạo chuyên sâu' },
      ],
    },
    {
      ...createArticleBlock('button'),
      label: 'Đăng ký ngay',
      href: '/tu-van-tuyen-sinh',
      variant: 'outline',
      align: 'center',
      openInNewTab: true,
    },
    { ...createArticleBlock('quote'), text: 'Học đi đôi với hành.', author: 'Khoa CNTT' },
    {
      ...createArticleBlock('table'),
      headers: ['STT', 'Học phần'],
      rows: [['1', 'Kỹ thuật phần mềm']],
    },
    {
      ...createArticleBlock('video'),
      url: 'https://youtu.be/dQw4w9WgXcQ',
      title: 'Video khoa',
    },
    createArticleBlock('divider'),
    {
      ...createArticleBlock('html'),
      html: '<div style="padding:8px"><strong>Khối tùy chỉnh</strong><script>bad()</script></div>',
    },
  ]

  const html = serializeArticleBlocksToHtml(blocks)
  assert.doesNotMatch(html, /<script/)
  assert.match(html, /data-block-type="quote"/)
  assert.match(html, /<cite/)
  assert.match(html, /https:\/\/www\.youtube\.com\/embed\/dQw4w9WgXcQ/)

  // Survives full client/admin sanitization before reopening
  const sanitized = sanitizeRichHtml(html)
  const parsed = parseHtmlToArticleBlocks(sanitized)

  assert.equal(parsed.length, 11)
  assert.deepEqual(
    parsed.map((b) => b.type),
    ['heading', 'paragraph', 'image', 'callout', 'columns', 'button', 'quote', 'table', 'video', 'divider', 'html']
  )
  assert.equal(parsed[0].level, 3)
  assert.equal(parsed[0].align, 'center')
  assert.equal(parsed[1].text, 'Dòng 1\nDòng 2')
  assert.equal(parsed[2].caption, 'Toàn cảnh trường')
  assert.equal(parsed[3].tone, 'info')
  assert.equal(parsed[4].columns.length, 2)
  assert.equal(parsed[5].variant, 'outline')
  assert.equal(parsed[5].openInNewTab, true)
  assert.equal(parsed[6].author, 'Khoa CNTT')
  assert.deepEqual(parsed[7].headers, ['STT', 'Học phần'])
  assert.equal(parsed[8].url, 'https://www.youtube.com/embed/dQw4w9WgXcQ')
  assert.match(parsed[10].html, /<strong>Khối tùy chỉnh<\/strong>/)
})

test('parseHtmlToArticleBlocks preserves arbitrary legacy HTML verbatim without data loss', () => {
  const legacy = '<section class="custom-banner"><p>Bài viết <a href="/gioi-thieu">có link</a></p></section>'
  const parsed = parseHtmlToArticleBlocks(legacy)
  assert.equal(parsed.length, 1)
  assert.equal(parsed[0].type, 'html')
  assert.match(parsed[0].html, /custom-banner/)
  assert.match(parsed[0].html, /href="\/gioi-thieu"/)
})

test('normalizeVideoEmbedUrl converts safe YouTube/Vimeo links and rejects unsafe URLs', () => {
  assert.equal(
    normalizeVideoEmbedUrl('https://www.youtube.com/watch?v=abc123XYZ'),
    'https://www.youtube.com/embed/abc123XYZ'
  )
  assert.equal(
    normalizeVideoEmbedUrl('https://www.youtube.com/shorts/short999'),
    'https://www.youtube.com/embed/short999'
  )
  assert.equal(
    normalizeVideoEmbedUrl('https://vimeo.com/123456789'),
    'https://player.vimeo.com/video/123456789'
  )
  assert.equal(normalizeVideoEmbedUrl('javascript:alert(1)'), null)
  assert.equal(normalizeVideoEmbedUrl('https://evil.example/video/123'), null)
})
