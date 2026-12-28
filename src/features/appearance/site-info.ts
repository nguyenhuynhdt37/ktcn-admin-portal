import type { ChromeBlock } from './schema'

export type AppearanceTabKey = 'header-footer' | 'theme-effects' | 'site-info'

/** Đọc tab từ địa chỉ trang; hai tab cũ đã gộp vào Thông tin chung nên liên kết cũ vẫn mở đúng. */
export function resolveTab(raw: string | null): AppearanceTabKey {
  if (raw === 'branding' || raw === 'contact-links') return 'site-info'
  return raw === 'theme-effects' || raw === 'site-info' ? raw : 'header-footer'
}

export type SiteInfoSection = 'brand' | 'contact' | 'links' | 'copyright'
export const siteInfoSectionId = (section: SiteInfoSection) => `site-info-${section}`

type BlockLike = Pick<ChromeBlock, 'type'> & Partial<ChromeBlock>

/** Nhóm trong Thông tin chung mà khối lấy dữ liệu; null nếu khối không dùng thông tin chung. */
export function siteInfoSection(block: BlockLike): SiteInfoSection | null {
  switch (block.type) {
    case 'brand':
    case 'logo':
      return 'brand'
    case 'contact':
      return 'contact'
    case 'social':
      return block.links?.length ? null : 'contact'
    case 'copyright':
      return 'copyright'
    case 'links':
      return ['useful_links', 'quick_links', 'external_links'].includes(block.source ?? '')
        ? 'links'
        : null
    default:
      return null
  }
}

/** Khối đã nhập nội dung riêng, nên sửa ở Thông tin chung không đổi phần đó. */
export function overridesSiteInfo(block: BlockLike) {
  const image = [block.image_object_key, block.image_alt_vi, block.image_alt_en]
  const own: Partial<Record<ChromeBlock['type'], (string | null | undefined)[]>> = {
    brand: [block.title_vi, block.title_en, ...image],
    logo: image,
    contact: [block.title_vi, block.title_en],
    copyright: [block.text_vi, block.text_en],
  }
  return (own[block.type] ?? []).some(Boolean)
}
