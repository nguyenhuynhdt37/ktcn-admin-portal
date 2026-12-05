export interface HtmlSnippet {
  id: string
  label: string
  description?: string
  html: string
}

export interface HtmlShortcodeItem {
  token: string
  label: string
  group?: string
}

const VOID_TAGS = new Set([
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

const INLINE_TAGS = new Set([
  'a',
  'abbr',
  'b',
  'bdi',
  'bdo',
  'cite',
  'code',
  'del',
  'em',
  'i',
  'ins',
  'kbd',
  'mark',
  'q',
  's',
  'small',
  'span',
  'strong',
  'sub',
  'sup',
  'time',
  'u',
])

/**
 * Pretty-print CMS HTML with predictable 2-space indentation for readability in HTML mode.
 */
export function formatHtml(raw: string): string {
  const input = (raw || '').trim()
  if (!input) return ''

  const tokens = input
    .replace(/>\s+</g, '><')
    .split(/(<[^>]+>)/g)
    .map((part) => part.trim())
    .filter(Boolean)

  const lines: string[] = []
  let depth = 0

  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i]
    const closeMatch = token.match(/^<\/([a-zA-Z0-9-]+)\s*>$/)
    if (closeMatch) {
      const tag = closeMatch[1].toLowerCase()
      if (!INLINE_TAGS.has(tag)) {
        depth = Math.max(0, depth - 1)
      }
      lines.push(`${'  '.repeat(depth)}${token}`)
      continue
    }

    const openMatch = token.match(/^<([a-zA-Z0-9-]+)(?:\s[^>]*)?(\/?)>$/)
    if (openMatch) {
      const tag = openMatch[1].toLowerCase()
      const selfClosing = Boolean(openMatch[2]) || VOID_TAGS.has(tag)

      // Keep simple <tag>short text</tag> on one line for cleaner HTML editing.
      const next = tokens[i + 1]
      const afterNext = tokens[i + 2]
      if (
        !selfClosing &&
        next &&
        !next.startsWith('<') &&
        afterNext?.toLowerCase() === `</${tag}>`
      ) {
        lines.push(`${'  '.repeat(depth)}${token}${next}${afterNext}`)
        i += 2
        continue
      }

      lines.push(`${'  '.repeat(depth)}${token}`)
      if (!selfClosing && !INLINE_TAGS.has(tag)) {
        depth += 1
      }
      continue
    }

    lines.push(`${'  '.repeat(depth)}${token}`)
  }

  return lines.join('\n')
}

/**
 * Warn editors before saving if raw HTML contains markup that security sanitization will strip.
 */
export function detectUnsafeHtmlWarnings(raw: string): string[] {
  if (!raw) return []
  const warnings: string[] = []
  if (/<script[\s>]/i.test(raw)) {
    warnings.push('Thẻ <script> không được phép và sẽ bị loại bỏ tự động.')
  }
  if (/<style[\s>]/i.test(raw)) {
    warnings.push('Thẻ <style> không được phép; hãy dùng thuộc tính style="..." trực tiếp trên thẻ.')
  }
  if (/<svg[\s>]/i.test(raw)) {
    warnings.push('Thẻ <svg> nội tuyến sẽ bị loại bỏ vì lý do bảo mật; hãy dùng ảnh <img>.')
  }
  if (/<(form|input|textarea|select|button)[\s>]/i.test(raw)) {
    warnings.push('Thẻ biểu mẫu (<form>/<input>/<button>) không được phép trong HTML tự do.')
  }
  if (/\son[a-z]+\s*=/i.test(raw)) {
    warnings.push('Thuộc tính sự kiện JavaScript (onclick, onerror...) sẽ bị gỡ bỏ tự động.')
  }
  if (/javascript\s*:/i.test(raw) || /srcdoc\s*=/i.test(raw)) {
    warnings.push('Liên kết javascript: hoặc iframe srcdoc không hợp lệ và sẽ bị chặn.')
  }
  if (/url\s*\(/i.test(raw)) {
    warnings.push('Hàm CSS url(...) trong style không được phép; hãy dùng thẻ <img> hoặc màu nền.')
  }
  return warnings
}

/**
 * Insert a snippet or token at a textarea selection range without mutating inputs.
 */
export function insertTextAtSelection(
  value: string,
  start: number,
  end: number,
  insertion: string
): { value: string; cursor: number } {
  const safeStart = Math.max(0, Math.min(start, value.length))
  const safeEnd = Math.max(safeStart, Math.min(end, value.length))
  const nextValue = value.slice(0, safeStart) + insertion + value.slice(safeEnd)
  return {
    value: nextValue,
    cursor: safeStart + insertion.length,
  }
}

export const ARTICLE_HTML_SNIPPETS: HtmlSnippet[] = [
  {
    id: 'heading',
    label: 'Tiêu đề H2',
    description: 'Chèn mục lớn trong bài viết',
    html: '<h2>Tiêu đề mục mới</h2>\n<p>Nhập nội dung đoạn văn tại đây...</p>\n',
  },
  {
    id: 'callout',
    label: 'Khung thông báo',
    description: 'Hộp nhấn mạnh giống WordPress Callout',
    html:
      '<div style="background-color: #f8eeee; border-left: 4px solid #860012; padding: 16px 20px; border-radius: 6px; margin: 16px 0;">\n' +
      '  <p style="margin: 0; font-weight: 700; color: #860012;">Lưu ý quan trọng</p>\n' +
      '  <p style="margin: 6px 0 0 0;">Nhập nội dung thông báo hoặc điểm nhấn của bài viết tại đây.</p>\n' +
      '</div>\n',
  },
  {
    id: 'two-columns',
    label: 'Bố cục 2 cột',
    description: 'Chia 2 cột tự động co giãn trên mobile',
    html:
      '<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px; margin: 16px 0;">\n' +
      '  <div style="border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; background-color: #ffffff;">\n' +
      '    <h3>Cột 1</h3>\n' +
      '    <p>Nội dung cột thứ nhất.</p>\n' +
      '  </div>\n' +
      '  <div style="border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; background-color: #ffffff;">\n' +
      '    <h3>Cột 2</h3>\n' +
      '    <p>Nội dung cột thứ hai.</p>\n' +
      '  </div>\n' +
      '</div>\n',
  },
  {
    id: 'table',
    label: 'Bảng dữ liệu',
    description: 'Bảng 3 cột có tiêu đề',
    html:
      '<table>\n' +
      '  <thead>\n' +
      '    <tr>\n' +
      '      <th>STT</th>\n' +
      '      <th>Nội dung</th>\n' +
      '      <th>Ghi chú</th>\n' +
      '    </tr>\n' +
      '  </thead>\n' +
      '  <tbody>\n' +
      '    <tr>\n' +
      '      <td>1</td>\n' +
      '      <td>Mục thông tin mẫu</td>\n' +
      '      <td>Chi tiết bổ sung</td>\n' +
      '    </tr>\n' +
      '  </tbody>\n' +
      '</table>\n',
  },
  {
    id: 'cta-button',
    label: 'Nút liên kết',
    description: 'Nút bấm nổi bật dẫn tới trang đăng ký/tài liệu',
    html:
      '<p style="text-align: center; margin: 20px 0;">\n' +
      '  <a href="/tu-van-tuyen-sinh" style="display: inline-block; background-color: #860012; color: #ffffff; padding: 10px 22px; border-radius: 6px; text-decoration: none; font-weight: 600;">Đăng ký tư vấn ngay</a>\n' +
      '</p>\n',
  },
  {
    id: 'quote',
    label: 'Trích dẫn',
    description: 'Khối trích dẫn phát biểu',
    html: '<blockquote>\n  <p>“Nhập nội dung trích dẫn tại đây.”</p>\n</blockquote>\n',
  },
]
