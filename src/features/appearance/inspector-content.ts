import { env } from '@/app/config/env'
import type { ChromeBlock, ChromeSiteSettings, ChromeSlot } from './types'

type Locale = 'vi' | 'en'
const alternate = { vi: 'en', en: 'vi' } as const

export function blockHasImage(block: ChromeBlock) {
  return ['brand', 'logo', 'image'].includes(block.type)
}

function collegeName(settings: ChromeSiteSettings | undefined, locale: Locale) {
  return settings?.[`college_name_${locale}`] ||
    (locale === 'en' ? 'College of Engineering and Technology' : 'Trường Kỹ thuật và Công nghệ')
}

export function inheritedTitle(block: ChromeBlock, settings: ChromeSiteSettings | undefined, locale: Locale) {
  const translated = block[`title_${alternate[locale]}`]
  if (translated) return translated
  switch (block.type) {
    case 'brand':
      return collegeName(settings, locale).replace(/\s*[-–,]\s*(Trường Đại học Vinh|Vinh University)$/i, '')
    case 'contact':
      return collegeName(settings, locale)
    case 'search':
      return locale === 'en' ? 'Search news, announcements…' : 'Tìm kiếm tin tức, thông báo…'
    case 'admin_login':
      return locale === 'en' ? 'Sign in' : 'Đăng nhập'
    case 'link':
    case 'button':
      return block[`text_${locale}`] || block[`text_${alternate[locale]}`]
    case 'links':
      if (block.source === 'faculties') return locale === 'en' ? 'Organisation' : 'Cơ cấu tổ chức'
      if (block.source === 'useful_links') return locale === 'en' ? 'Useful links' : 'Liên kết'
      return ''
    default:
      return ''
  }
}

export function inheritedText(block: ChromeBlock, settings: ChromeSiteSettings | undefined, locale: Locale) {
  const translated = block[`text_${alternate[locale]}`]
  if (translated) return translated
  if (block.type === 'brand') return locale === 'en' ? 'VINH UNIVERSITY' : 'TRƯỜNG ĐẠI HỌC VINH'
  if (block.type === 'copyright') {
    return settings?.[`copyright_${locale}`] || `© {year} ${collegeName(settings, locale)}.`
  }
  return ''
}

export function inheritedImage(block: ChromeBlock, settings: ChromeSiteSettings | undefined, slot: ChromeSlot) {
  if (block.type !== 'brand' && block.type !== 'logo') return ''
  const key = block.type === 'brand' ? 'header' : slot
  return settings?.[`${key}_logo_url`] || settings?.[`${key}_logo_object_key`] ||
    new URL('/images/cet-emblem.png', env.VITE_PUBLIC_SITE_URL).href
}

export function inheritedImageAlt(block: ChromeBlock, settings: ChromeSiteSettings | undefined, locale: Locale) {
  const translated = block[`image_alt_${alternate[locale]}`]
  if (block.type === 'brand') {
    const hasCustomLogo = block.image_object_key || settings?.header_logo_url || settings?.header_logo_object_key
    return translated ||
      (hasCustomLogo ? settings?.[`logo_alt_${locale}`] : undefined) ||
      (locale === 'en' ? 'College emblem' : 'Biểu trưng Trường Kỹ thuật và Công nghệ')
  }
  const configured = settings?.[`logo_alt_${locale}`] || settings?.[`logo_alt_${alternate[locale]}`]
  return translated || configured || ''
}
