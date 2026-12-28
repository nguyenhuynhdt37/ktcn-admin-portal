import { env } from '@/app/config/env'

/** Địa chỉ trang trên website công khai, khớp với đường dẫn của ktcn-client-frontend. */
type Lang = 'vi' | 'en'

const pageUrl = (lang: Lang, path: string) =>
  `${env.VITE_PUBLIC_SITE_URL.replace(/\/+$/, '')}/${lang}/${path}`

export const publicSiteHost = new URL(env.VITE_PUBLIC_SITE_URL).host

export const articlePublicUrl = (slug: string, lang: Lang) => pageUrl(lang, slug)

export const categoryPublicUrl = (slug: string, lang: Lang) =>
  pageUrl(lang, `${lang === 'en' ? 'search' : 'tim-kiem'}?category_slug=${slug}`)

export function departmentPublicUrl(slug: string, unitType: string | undefined, lang: Lang) {
  // Cùng cách nhận biết khoa với backend (chatbot/knowledge.py).
  const isFaculty = unitType === 'faculty' || /^(khoa|faculty)-/.test(slug)
  const section = isFaculty
    ? { vi: 'khoa', en: 'faculties' }
    : { vi: 'bo-mon', en: 'departments' }
  return pageUrl(lang, `${section[lang]}/${slug}`)
}
