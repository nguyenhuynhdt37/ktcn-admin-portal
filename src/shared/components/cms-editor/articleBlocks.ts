import { sanitizeHref, sanitizeRichHtml } from '../../utils/security.ts'

export type ArticleBlockType =
  | 'heading'
  | 'paragraph'
  | 'image'
  | 'callout'
  | 'columns'
  | 'button'
  | 'quote'
  | 'table'
  | 'video'
  | 'divider'
  | 'html'

export type BlockAlign = 'left' | 'center' | 'right'
export type CalloutTone = 'brand' | 'info' | 'warning' | 'success'
export type ButtonVariant = 'primary' | 'outline' | 'dark'

export interface ArticleBlockBase {
  id: string
  type: ArticleBlockType
}

export interface HeadingBlock extends ArticleBlockBase {
  type: 'heading'
  level: 2 | 3 | 4
  text: string
  align: BlockAlign
}

export interface ParagraphBlock extends ArticleBlockBase {
  type: 'paragraph'
  text: string
  align: BlockAlign
}

export interface ImageBlock extends ArticleBlockBase {
  type: 'image'
  src: string
  alt: string
  caption: string
  align: BlockAlign
}

export interface CalloutBlock extends ArticleBlockBase {
  type: 'callout'
  tone: CalloutTone
  title: string
  text: string
}

export interface ColumnCard {
  title: string
  text: string
}

export interface ColumnsBlock extends ArticleBlockBase {
  type: 'columns'
  columns: ColumnCard[]
}

export interface ButtonBlock extends ArticleBlockBase {
  type: 'button'
  label: string
  href: string
  align: BlockAlign
  variant: ButtonVariant
  openInNewTab: boolean
}

export interface QuoteBlock extends ArticleBlockBase {
  type: 'quote'
  text: string
  author: string
}

export interface TableBlock extends ArticleBlockBase {
  type: 'table'
  headers: string[]
  rows: string[][]
}

export interface VideoBlock extends ArticleBlockBase {
  type: 'video'
  url: string
  title: string
}

export interface DividerBlock extends ArticleBlockBase {
  type: 'divider'
}

export interface RawHtmlBlock extends ArticleBlockBase {
  type: 'html'
  html: string
}

export type ArticleBlock =
  | HeadingBlock
  | ParagraphBlock
  | ImageBlock
  | CalloutBlock
  | ColumnsBlock
  | ButtonBlock
  | QuoteBlock
  | TableBlock
  | VideoBlock
  | DividerBlock
  | RawHtmlBlock

export interface ArticlePaletteItem {
  type: ArticleBlockType
  label: string
  description: string
  group: 'text' | 'layout' | 'media'
}

export const ARTICLE_BLOCK_PALETTE: ArticlePaletteItem[] = [
  { type: 'heading', label: 'Tiêu đề mục', description: 'Tiêu đề H2, H3 hoặc H4', group: 'text' },
  { type: 'paragraph', label: 'Đoạn văn', description: 'Nội dung văn bản chuẩn', group: 'text' },
  { type: 'callout', label: 'Khung nhấn mạnh', description: 'Hộp lưu ý / thông báo nổi bật', group: 'text' },
  { type: 'quote', label: 'Trích dẫn', description: 'Phát biểu kèm tác giả', group: 'text' },
  { type: 'columns', label: 'Bố cục nhiều cột', description: 'Chia 2–3 thẻ nội dung linh hoạt', group: 'layout' },
  { type: 'table', label: 'Bảng dữ liệu', description: 'Bảng hàng/cột có tiêu đề', group: 'layout' },
  { type: 'button', label: 'Nút hành động', description: 'Nút liên kết CTA nổi bật', group: 'layout' },
  { type: 'divider', label: 'Đường phân cách', description: 'Đường kẻ ngang ngăn mục', group: 'layout' },
  { type: 'image', label: 'Hình ảnh', description: 'Ảnh tải lên kèm chú thích', group: 'media' },
  { type: 'video', label: 'Video nhúng', description: 'YouTube hoặc Vimeo chuẩn HTTPS', group: 'media' },
  { type: 'html', label: 'Mã HTML tùy chỉnh', description: 'Chèn đoạn HTML/CSS tự do', group: 'media' },
]

export const ARTICLE_BLOCK_LABELS: Record<ArticleBlockType, string> = Object.fromEntries(
  ARTICLE_BLOCK_PALETTE.map((item) => [item.type, item.label])
) as Record<ArticleBlockType, string>

const CALLOUT_STYLES: Record<CalloutTone, { bg: string; border: string; titleColor: string }> = {
  brand: { bg: '#f8eeee', border: '#860012', titleColor: '#860012' },
  info: { bg: '#eff6ff', border: '#1d4ed8', titleColor: '#1e3a8a' },
  warning: { bg: '#fffbeb', border: '#d97706', titleColor: '#92400e' },
  success: { bg: '#f0fdf4', border: '#15803d', titleColor: '#166534' },
}

const BUTTON_STYLES: Record<ButtonVariant, string> = {
  primary: 'background-color: #860012; color: #ffffff; border: 1px solid #860012;',
  outline: 'background-color: transparent; color: #860012; border: 2px solid #860012;',
  dark: 'background-color: #1e293b; color: #ffffff; border: 1px solid #1e293b;',
}

const newBlockId = () => crypto.randomUUID()

export function createArticleBlock(type: ArticleBlockType): ArticleBlock {
  const id = newBlockId()
  switch (type) {
    case 'heading':
      return { id, type, level: 2, text: 'Tiêu đề mục mới', align: 'left' }
    case 'paragraph':
      return { id, type, text: 'Nhập nội dung đoạn văn của bạn tại đây...', align: 'left' }
    case 'image':
      return { id, type, src: '', alt: '', caption: '', align: 'center' }
    case 'callout':
      return {
        id,
        type,
        tone: 'brand',
        title: 'Lưu ý quan trọng',
        text: 'Nhập thông tin nổi bật hoặc thông báo cần chú ý tại đây.',
      }
    case 'columns':
      return {
        id,
        type,
        columns: [
          { title: 'Cột 1', text: 'Nội dung tóm tắt cho cột thứ nhất.' },
          { title: 'Cột 2', text: 'Nội dung tóm tắt cho cột thứ hai.' },
        ],
      }
    case 'button':
      return {
        id,
        type,
        label: 'Đăng ký tư vấn ngay',
        href: '/tu-van-tuyen-sinh',
        align: 'center',
        variant: 'primary',
        openInNewTab: false,
      }
    case 'quote':
      return {
        id,
        type,
        text: 'Nhập nội dung trích dẫn hoặc phát biểu tiêu biểu tại đây.',
        author: 'Trường Kỹ thuật và Công nghệ',
      }
    case 'table':
      return {
        id,
        type,
        headers: ['STT', 'Nội dung', 'Ghi chú'],
        rows: [
          ['1', 'Mục thông tin 1', 'Chi tiết bổ sung'],
          ['2', 'Mục thông tin 2', 'Chi tiết bổ sung'],
        ],
      }
    case 'video':
      return {
        id,
        type,
        url: '',
        title: 'Video giới thiệu',
      }
    case 'divider':
      return { id, type }
    case 'html':
      return {
        id,
        type,
        html: '<div style="padding: 12px; border: 1px dashed #cbd5e1; border-radius: 6px;"><p>Nội dung HTML tùy chỉnh</p></div>',
      }
  }
}

export function duplicateArticleBlock(block: ArticleBlock): ArticleBlock {
  return { ...structuredClone(block), id: newBlockId() }
}

/**
 * Convert standard YouTube / Vimeo URLs into sanitized HTTPS embed URLs.
 */
export function normalizeVideoEmbedUrl(rawUrl: string): string | null {
  const cleaned = (rawUrl || '').trim()
  if (!cleaned) return null
  try {
    const parsed = new URL(cleaned)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null
    const host = parsed.hostname.toLowerCase()

    if (host === 'youtu.be') {
      const videoId = parsed.pathname.replace(/^\/+/, '').split('/')[0]
      return /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)
        ? `https://www.youtube.com/embed/${videoId}`
        : null
    }
    if (
      host === 'www.youtube.com' ||
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'www.youtube-nocookie.com'
    ) {
      if (parsed.pathname.startsWith('/embed/')) {
        const videoId = parsed.pathname.slice('/embed/'.length).split('/')[0]
        return /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)
          ? `https://www.youtube.com/embed/${videoId}`
          : null
      }
      if (parsed.pathname.startsWith('/shorts/')) {
        const videoId = parsed.pathname.slice('/shorts/'.length).split('/')[0]
        return /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)
          ? `https://www.youtube.com/embed/${videoId}`
          : null
      }
      const v = parsed.searchParams.get('v') || ''
      return /^[a-zA-Z0-9_-]{6,20}$/.test(v) ? `https://www.youtube.com/embed/${v}` : null
    }
    if (host === 'vimeo.com' || host === 'www.vimeo.com') {
      const videoId = parsed.pathname.replace(/^\/+/, '').split('/')[0]
      return /^\d{4,15}$/.test(videoId) ? `https://player.vimeo.com/video/${videoId}` : null
    }
    if (host === 'player.vimeo.com' && parsed.pathname.startsWith('/video/')) {
      const videoId = parsed.pathname.slice('/video/'.length).split('/')[0]
      return /^\d{4,15}$/.test(videoId) ? `https://player.vimeo.com/video/${videoId}` : null
    }
  } catch {
    return null
  }
  return null
}

function escapeHtmlText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function unescapeHtmlText(value: string): string {
  return value
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
}

function encodeParagraphText(value: string): string {
  return escapeHtmlText(value).replace(/\r?\n/g, '<br />')
}

function serializeSingleBlock(block: ArticleBlock): string {
  switch (block.type) {
    case 'heading': {
      const tag = `h${block.level}`
      const alignStyle = block.align !== 'left' ? ` style="text-align: ${block.align};"` : ''
      return `<${tag} data-block-type="heading"${alignStyle}>${escapeHtmlText(block.text)}</${tag}>`
    }
    case 'paragraph': {
      const alignStyle = block.align !== 'left' ? ` style="text-align: ${block.align};"` : ''
      return `<p data-block-type="paragraph"${alignStyle}>${encodeParagraphText(block.text)}</p>`
    }
    case 'image': {
      const safeSrc = sanitizeHref(block.src, '')
      if (!safeSrc) return ''
      const captionHtml = block.caption.trim()
        ? `\n  <figcaption style="margin-top: 8px; font-size: 13px; color: #64748b; text-align: ${block.align};">${escapeHtmlText(block.caption)}</figcaption>`
        : ''
      return (
        `<figure data-block-type="image" style="margin: 18px 0; text-align: ${block.align};">\n` +
        `  <img src="${escapeHtmlText(safeSrc)}" alt="${escapeHtmlText(block.alt)}" style="max-width: 100%; height: auto; border-radius: 6px; display: inline-block;" />` +
        `${captionHtml}\n` +
        `</figure>`
      )
    }
    case 'callout': {
      const palette = CALLOUT_STYLES[block.tone] || CALLOUT_STYLES.brand
      const titleHtml = block.title.trim()
        ? `\n  <p style="margin: 0; font-weight: 700; color: ${palette.titleColor};">${escapeHtmlText(block.title)}</p>`
        : ''
      const bodyMargin = block.title.trim() ? '6px 0 0 0' : '0'
      return (
        `<div data-block-type="callout" class="cms-callout-${block.tone}" style="background-color: ${palette.bg}; border-left: 4px solid ${palette.border}; padding: 16px 20px; border-radius: 6px; margin: 16px 0;">` +
        `${titleHtml}\n` +
        `  <p style="margin: ${bodyMargin};">${encodeParagraphText(block.text)}</p>\n` +
        `</div>`
      )
    }
    case 'columns': {
      const cols = block.columns.length ? block.columns : [{ title: '', text: '' }]
      const cards = cols
        .map(
          (col) =>
            `  <div style="border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; background-color: #ffffff;">\n` +
            `    <h3 style="margin: 0 0 8px 0; font-size: 16px; font-weight: 700;">${escapeHtmlText(col.title)}</h3>\n` +
            `    <p style="margin: 0;">${encodeParagraphText(col.text)}</p>\n` +
            `  </div>`
        )
        .join('\n')
      return (
        `<div data-block-type="columns" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; margin: 16px 0;">\n` +
        `${cards}\n` +
        `</div>`
      )
    }
    case 'button': {
      const safeHref = sanitizeHref(block.href, '#')
      const variantCss = BUTTON_STYLES[block.variant] || BUTTON_STYLES.primary
      const targetAttr = block.openInNewTab ? ' target="_blank" rel="noopener noreferrer"' : ''
      return (
        `<p data-block-type="button" class="cms-btn-${block.variant}" style="text-align: ${block.align}; margin: 20px 0;">\n` +
        `  <a href="${escapeHtmlText(safeHref)}"${targetAttr} style="display: inline-block; ${variantCss} padding: 10px 22px; border-radius: 6px; text-decoration: none; font-weight: 600;">${escapeHtmlText(block.label || 'Tìm hiểu thêm')}</a>\n` +
        `</p>`
      )
    }
    case 'quote': {
      const citeHtml = block.author.trim()
        ? `\n  <cite style="display: block; margin-top: 8px; font-size: 13px; color: #64748b; font-style: normal;">— ${escapeHtmlText(block.author)}</cite>`
        : ''
      return (
        `<blockquote data-block-type="quote" style="border-left: 4px solid #860012; padding: 12px 18px; margin: 16px 0; background-color: #f8fafc; border-radius: 0 6px 6px 0;">\n` +
        `  <p style="margin: 0; font-style: italic;">${encodeParagraphText(block.text)}</p>` +
        `${citeHtml}\n` +
        `</blockquote>`
      )
    }
    case 'table': {
      const colCount = Math.max(1, block.headers.length)
      const thead = block.headers
        .slice(0, colCount)
        .map((cell) => `      <th>${escapeHtmlText(cell)}</th>`)
        .join('\n')
      const tbody = block.rows
        .map((row) => {
          const cells = Array.from({ length: colCount }, (_, i) =>
            `      <td>${escapeHtmlText(row[i] ?? '')}</td>`
          ).join('\n')
          return `    <tr>\n${cells}\n    </tr>`
        })
        .join('\n')
      return (
        `<table data-block-type="table">\n` +
        `  <thead>\n    <tr>\n${thead}\n    </tr>\n  </thead>\n` +
        `  <tbody>\n${tbody}\n  </tbody>\n` +
        `</table>`
      )
    }
    case 'video': {
      const embedUrl = normalizeVideoEmbedUrl(block.url)
      if (!embedUrl) return ''
      const safeTitle = escapeHtmlText(block.title || 'Video')
      return (
        `<div data-block-type="video" style="margin: 18px 0; border-radius: 8px; overflow: hidden;">\n` +
        `  <iframe src="${escapeHtmlText(embedUrl)}" title="${safeTitle}" width="100%" height="420" allowfullscreen="true" loading="lazy"></iframe>\n` +
        `</div>`
      )
    }
    case 'divider':
      return '<hr data-block-type="divider" style="border: 0; border-top: 1px solid #cbd5e1; margin: 24px 0;" />'
    case 'html': {
      const cleaned = sanitizeRichHtml(block.html).trim()
      if (!cleaned) return ''
      return `<div data-block-type="html">\n${cleaned}\n</div>`
    }
  }
}

/**
 * Serialize structured article blocks into clean, sanitized semantic HTML with data-block-type markers.
 */
export function serializeArticleBlocksToHtml(blocks: ArticleBlock[]): string {
  return blocks
    .map(serializeSingleBlock)
    .filter((chunk) => chunk.trim().length > 0)
    .join('\n\n')
}

/* -------------------------------------------------------------------------- */
/*  Lightweight pure-TS HTML parser (works identically in Browser & Node.js)  */
/* -------------------------------------------------------------------------- */

interface ParsedElement {
  kind: 'element'
  tag: string
  attrs: Record<string, string>
  children: ParsedNode[]
  start: number
  end: number
  innerStart: number
  innerEnd: number
}

interface ParsedText {
  kind: 'text'
  value: string
  start: number
  end: number
}

type ParsedNode = ParsedElement | ParsedText

const VOID_HTML_TAGS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
])

function parseAttrs(raw: string): Record<string, string> {
  const attrs: Record<string, string> = {}
  const re = /([a-zA-Z0-9:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g
  let match: RegExpExecArray | null
  while ((match = re.exec(raw)) !== null) {
    const name = match[1].toLowerCase()
    const value = match[2] ?? match[3] ?? match[4] ?? ''
    attrs[name] = unescapeHtmlText(value)
  }
  return attrs
}

function parseHtmlNodes(html: string): ParsedNode[] {
  const root: ParsedElement = {
    kind: 'element',
    tag: '#root',
    attrs: {},
    children: [],
    start: 0,
    end: html.length,
    innerStart: 0,
    innerEnd: html.length,
  }
  const stack: ParsedElement[] = [root]
  const tagRe = /<!--[\s\S]*?-->|<\/([a-zA-Z][a-zA-Z0-9-]*)\s*>|<([a-zA-Z][a-zA-Z0-9-]*)(\s[^>]*?)?(\/?)>/g
  let cursor = 0
  let match: RegExpExecArray | null

  while ((match = tagRe.exec(html)) !== null) {
    if (match.index > cursor) {
      stack[stack.length - 1].children.push({
        kind: 'text',
        value: html.slice(cursor, match.index),
        start: cursor,
        end: match.index,
      })
    }
    cursor = tagRe.lastIndex

    const full = match[0]
    if (full.startsWith('<!--')) continue

    const closeTag = match[1]?.toLowerCase()
    if (closeTag) {
      for (let i = stack.length - 1; i >= 1; i -= 1) {
        if (stack[i].tag === closeTag) {
          for (let j = stack.length - 1; j >= i; j -= 1) {
            const popped = stack.pop()!
            popped.innerEnd = j === i ? match.index : match.index
            popped.end = j === i ? cursor : match.index
          }
          break
        }
      }
      continue
    }

    const openTag = match[2].toLowerCase()
    const rawAttrs = match[3] || ''
    const selfClosing = Boolean(match[4]) || VOID_HTML_TAGS.has(openTag)
    const node: ParsedElement = {
      kind: 'element',
      tag: openTag,
      attrs: parseAttrs(rawAttrs),
      children: [],
      start: match.index,
      end: cursor,
      innerStart: cursor,
      innerEnd: cursor,
    }
    stack[stack.length - 1].children.push(node)
    if (!selfClosing) {
      stack.push(node)
    }
  }

  if (cursor < html.length) {
    stack[stack.length - 1].children.push({
      kind: 'text',
      value: html.slice(cursor),
      start: cursor,
      end: html.length,
    })
  }

  while (stack.length > 1) {
    const unclosed = stack.pop()!
    unclosed.innerEnd = html.length
    unclosed.end = html.length
  }

  return root.children
}

function getInnerText(node: ParsedNode): string {
  if (node.kind === 'text') return unescapeHtmlText(node.value)
  if (node.tag === 'br') return '\n'
  return node.children.map(getInnerText).join('')
}

function findFirstElement(node: ParsedElement, tag: string): ParsedElement | undefined {
  for (const child of node.children) {
    if (child.kind === 'element') {
      if (child.tag === tag) return child
      const nested = findFirstElement(child, tag)
      if (nested) return nested
    }
  }
  return undefined
}

function findDirectElements(node: ParsedElement, tag?: string): ParsedElement[] {
  return node.children.filter(
    (child): child is ParsedElement => child.kind === 'element' && (!tag || child.tag === tag)
  )
}

function extractAlignFromStyle(style?: string): BlockAlign {
  if (!style) return 'left'
  const match = style.match(/text-align\s*:\s*(left|center|right)/i)
  const val = match?.[1]?.toLowerCase()
  return val === 'center' || val === 'right' ? val : 'left'
}

function hasOnlyInlineChildren(node: ParsedElement): boolean {
  const inlineTags = new Set(['br', 'strong', 'b', 'em', 'i', 'u', 'span', 'small', 'mark'])
  return node.children.every((child) => child.kind === 'text' || inlineTags.has(child.tag))
}

function extractCalloutTone(node: ParsedElement): CalloutTone {
  const cls = node.attrs.class || ''
  if (cls.includes('cms-callout-info')) return 'info'
  if (cls.includes('cms-callout-warning')) return 'warning'
  if (cls.includes('cms-callout-success')) return 'success'
  const style = (node.attrs.style || '').toLowerCase()
  if (style.includes('#1d4ed8') || style.includes('#eff6ff')) return 'info'
  if (style.includes('#d97706') || style.includes('#fffbeb')) return 'warning'
  if (style.includes('#15803d') || style.includes('#f0fdf4')) return 'success'
  return 'brand'
}

function extractButtonVariant(node: ParsedElement, anchor?: ParsedElement): ButtonVariant {
  const cls = node.attrs.class || ''
  if (cls.includes('cms-btn-outline')) return 'outline'
  if (cls.includes('cms-btn-dark')) return 'dark'
  const style = (anchor?.attrs.style || '').toLowerCase()
  if (style.includes('transparent')) return 'outline'
  if (style.includes('#1e293b')) return 'dark'
  return 'primary'
}

function parseElementToBlock(el: ParsedElement, rawHtml: string): ArticleBlock {
  const blockType = el.attrs['data-block-type']
  const outerHtml = rawHtml.slice(el.start, el.end).trim()
  const innerHtml = rawHtml.slice(el.innerStart, el.innerEnd).trim()

  if (blockType === 'html') {
    return { id: newBlockId(), type: 'html', html: innerHtml }
  }

  if (blockType === 'heading' || (!blockType && /^h[1-4]$/.test(el.tag))) {
    const rawLevel = Number(el.tag.slice(1))
    const level: 2 | 3 | 4 = rawLevel === 3 ? 3 : rawLevel === 4 ? 4 : 2
    return {
      id: newBlockId(),
      type: 'heading',
      level,
      text: getInnerText(el).trim(),
      align: extractAlignFromStyle(el.attrs.style),
    }
  }

  if (blockType === 'divider' || (!blockType && el.tag === 'hr')) {
    return { id: newBlockId(), type: 'divider' }
  }

  if (blockType === 'image' || (!blockType && el.tag === 'figure')) {
    const img = findFirstElement(el, 'img')
    if (img) {
      const figcaption = findFirstElement(el, 'figcaption')
      return {
        id: newBlockId(),
        type: 'image',
        src: img.attrs.src || '',
        alt: img.attrs.alt || '',
        caption: figcaption ? getInnerText(figcaption).trim() : '',
        align: extractAlignFromStyle(el.attrs.style),
      }
    }
  }

  if (blockType === 'callout') {
    const paragraphs = findDirectElements(el, 'p')
    if (paragraphs.length >= 2) {
      return {
        id: newBlockId(),
        type: 'callout',
        tone: extractCalloutTone(el),
        title: getInnerText(paragraphs[0]).trim(),
        text: paragraphs
          .slice(1)
          .map((p) => getInnerText(p).trim())
          .join('\n'),
      }
    }
    return {
      id: newBlockId(),
      type: 'callout',
      tone: extractCalloutTone(el),
      title: '',
      text: getInnerText(el).trim(),
    }
  }

  if (blockType === 'columns') {
    const cards = findDirectElements(el, 'div').map((div) => {
      const heading =
        findDirectElements(div, 'h3')[0] ||
        findDirectElements(div, 'h4')[0] ||
        findDirectElements(div, 'h2')[0]
      const paragraphs = findDirectElements(div, 'p')
      return {
        title: heading ? getInnerText(heading).trim() : '',
        text: paragraphs.length
          ? paragraphs.map((p) => getInnerText(p).trim()).join('\n')
          : heading
            ? ''
            : getInnerText(div).trim(),
      }
    })
    if (cards.length) {
      return { id: newBlockId(), type: 'columns', columns: cards }
    }
  }

  if (blockType === 'button') {
    const anchor = findFirstElement(el, 'a')
    if (anchor) {
      return {
        id: newBlockId(),
        type: 'button',
        label: getInnerText(anchor).trim(),
        href: anchor.attrs.href || '#',
        align: extractAlignFromStyle(el.attrs.style),
        variant: extractButtonVariant(el, anchor),
        openInNewTab: anchor.attrs.target === '_blank',
      }
    }
  }

  if (blockType === 'quote' || (!blockType && el.tag === 'blockquote')) {
    const cite = findFirstElement(el, 'cite')
    const paragraphs = findDirectElements(el, 'p')
    const authorRaw = cite ? getInnerText(cite).trim() : ''
    const author = authorRaw.replace(/^[—–-]\s*/, '')
    const text = paragraphs.length
      ? paragraphs.map((p) => getInnerText(p).trim()).join('\n')
      : getInnerText(el).replace(authorRaw, '').trim()
    return {
      id: newBlockId(),
      type: 'quote',
      text,
      author,
    }
  }

  if (blockType === 'table' || (!blockType && el.tag === 'table')) {
    const thead = findFirstElement(el, 'thead')
    const tbody = findFirstElement(el, 'tbody') || el
    const headerRow = thead ? findFirstElement(thead, 'tr') : undefined
    const headers = headerRow
      ? findDirectElements(headerRow)
          .filter((cell) => cell.tag === 'th' || cell.tag === 'td')
          .map((cell) => getInnerText(cell).trim())
      : []
    const bodyRows = findDirectElements(tbody, 'tr')
      .filter((tr) => tr !== headerRow)
      .map((tr) =>
        findDirectElements(tr)
          .filter((cell) => cell.tag === 'td' || cell.tag === 'th')
          .map((cell) => getInnerText(cell).trim())
      )
      .filter((cells) => cells.length > 0)
    const normalizedHeaders =
      headers.length > 0
        ? headers
        : bodyRows[0]?.map((_, idx) => `Cột ${idx + 1}`) || ['Cột 1', 'Cột 2']
    return {
      id: newBlockId(),
      type: 'table',
      headers: normalizedHeaders,
      rows: bodyRows.length ? bodyRows : [normalizedHeaders.map(() => '')],
    }
  }

  if (blockType === 'video') {
    const iframe = findFirstElement(el, 'iframe')
    if (iframe?.attrs.src) {
      return {
        id: newBlockId(),
        type: 'video',
        url: iframe.attrs.src,
        title: iframe.attrs.title || 'Video',
      }
    }
  }

  if (blockType === 'paragraph' || (!blockType && el.tag === 'p' && hasOnlyInlineChildren(el))) {
    // Only convert plain-text paragraphs cleanly; preserve rich inline markup (links/styled spans) verbatim in HTML block
    const hasRichTags = el.children.some(
      (child) => child.kind === 'element' && child.tag !== 'br'
    )
    if (blockType === 'paragraph' || !hasRichTags) {
      return {
        id: newBlockId(),
        type: 'paragraph',
        text: getInnerText(el).trim(),
        align: extractAlignFromStyle(el.attrs.style),
      }
    }
  }

  // Fallback: preserve arbitrary/complex HTML verbatim so no content is ever lost
  return {
    id: newBlockId(),
    type: 'html',
    html: outerHtml,
  }
}

/**
 * Parse article HTML back into structured drag-and-drop blocks.
 * Any unrecognized or richly formatted element is preserved verbatim inside an 'html' block.
 */
export function parseHtmlToArticleBlocks(rawHtml: string | null | undefined): ArticleBlock[] {
  const input = (rawHtml || '').trim()
  if (!input) return []

  const nodes = parseHtmlNodes(input)
  const blocks: ArticleBlock[] = []

  for (const node of nodes) {
    if (node.kind === 'text') {
      const trimmed = unescapeHtmlText(node.value).trim()
      if (trimmed) {
        blocks.push({
          id: newBlockId(),
          type: 'paragraph',
          text: trimmed,
          align: 'left',
        })
      }
      continue
    }
    blocks.push(parseElementToBlock(node, input))
  }

  return blocks
}
