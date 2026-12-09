import type { ZodIssue } from 'zod'
import { blockLabels, rowLabels } from './operations.ts'
import type { ChromeLayout, InspectorSection } from './types'

const fields: Record<string, string> = {
  title_vi: 'Tiêu đề (VI)',
  title_en: 'Tiêu đề (EN)',
  text_vi: 'Nội dung (VI)',
  text_en: 'Nội dung (EN)',
  href: 'Đường dẫn',
  image_object_key: 'Ảnh',
  image_alt_vi: 'Mô tả ảnh (VI)',
  image_alt_en: 'Mô tả ảnh (EN)',
  font_size: 'Cỡ chữ',
  font_family: 'Phông chữ',
  university_color: 'Màu chữ tên đại học',
  university_font_size: 'Cỡ chữ tên đại học',
  university_font_family: 'Phông chữ tên đại học',
  spacing: 'Khoảng đệm',
  width: 'Chiều rộng',
  padding_y: 'Khoảng đệm dọc',
  color: 'Màu chữ',
  background: 'Màu nền',
  item_limit: 'Số mục tối đa',
  menu_index: 'Chỉ số cột menu',
  label_vi: 'Tên liên kết (VI)',
  label_en: 'Tên liên kết (EN)',
  links: 'Danh sách liên kết',
  contact_items: 'Thông tin liên hệ',
}

function inspectorSection(field: string): InspectorSection {
  if (field === 'color' || field.startsWith('font_') || field.startsWith('university_'))
    return 'typography'
  if (['background', 'align', 'width', 'spacing', 'hidden_desktop', 'hidden_tablet', 'hidden_mobile'].includes(field))
    return 'display'
  return 'content'
}

export function describeLayoutIssue(layout: ChromeLayout, issue: ZodIssue) {
  const path = issue.path
  const row = layout.rows[Number(path[1])]
  const block = row?.zones[Number(path[3])]?.blocks[Number(path[5])]
  const field = String(path.at(-1) ?? '')
  const name = block ? blockLabels[block.type] : row ? rowLabels[row.kind] : 'Bố cục'
  const label = fields[field] ?? 'Cấu trúc hoặc giới hạn kích thước'
  return {
    id: block?.id ?? row?.id ?? null,
    section: inspectorSection(field),
    label: `${name} · ${label}`,
    message:
      field === 'href' || field === 'image_object_key'
        ? 'Nhập đường dẫn hợp lệ, không chứa khoảng trắng, dấu ngoặc vuông hoặc ký tự điều khiển.'
        : 'Kiểm tra độ dài, số nguyên và giới hạn giá trị.',
  }
}
