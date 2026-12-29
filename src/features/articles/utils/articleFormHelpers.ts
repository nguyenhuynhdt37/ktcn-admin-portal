import dayjs from 'dayjs'
import { SEO_CONFIG } from '../../../shared/constants/seo.ts'
import { generateSeoDescription, generateSeoTitle } from '../../../shared/utils/seo.ts'
import type { Article, ArticleCreatePayload } from '../types/articles.types'

export type ArticleFormStatus = 'PUBLISHED' | 'SCHEDULED' | 'ARCHIVED'

/**
 * Bài mới, bản nháp và bài đã đăng đều ẩn được. Bài lên lịch thì không: giờ hẹn cũ vẫn còn trên
 * máy chủ, nên khi đăng lại từ danh sách bài sẽ chưa hiện.
 */
export function canHideArticle(article: { status?: string | null } | null | undefined): boolean {
  return article?.status !== 'SCHEDULED'
}

export interface ArticleFormValues {
  viTitle: string
  viSlug: string
  viExcerpt: string
  viContent: string
  viSeoTitle: string
  viSeoDescription: string
  viCanonicalUrl: string
  viRobots: string
  viOgTitle: string
  viOgDescription: string
  enTitle: string
  enSlug: string
  enExcerpt: string
  enContent: string
  enSeoTitle: string
  enSeoDescription: string
  enCanonicalUrl: string
  enRobots: string
  enOgTitle: string
  enOgDescription: string
  categoryId: string
  departmentId?: string | null
  programId?: string | null
  tagIds: string[]
  status: ArticleFormStatus
  publishAt: string
  expireAt: string
  thumbnailKey: string | null
  coverKey: string | null
  isPinned: boolean
}

export interface ArticleFormErrors {
  vi?: { title?: string; content?: string }
  en?: { title?: string; content?: string }
  categoryId?: string
  publishAt?: string
  expireAt?: string
}

const LEGACY_SEO_TITLE_LENGTHS = [7, 14]
const EMBEDDED_MEDIA_TAG_RE = /<(img|iframe|video|audio|table|hr)\b/i

export function generateSlug(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .replace(/([^0-9a-z-\s])/g, '')
    .replace(/(\s+)/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/**
 * Returns true when HTML contains either visible plain text or embedded media/table blocks.
 */
export function hasMeaningfulHtmlContent(html: string | null | undefined): boolean {
  if (!html) return false
  const plainText = html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .trim()
  if (plainText.length > 0) return true
  return EMBEDDED_MEDIA_TAG_RE.test(html)
}

function stripSeoSuffix(rawSeoTitle: string | null | undefined): string {
  const value = rawSeoTitle || ''
  return value.endsWith(SEO_CONFIG.SUFFIX)
    ? value.slice(0, -SEO_CONFIG.SUFFIX.length)
    : value
}

/** Các bản trước tự cắt tiêu đề SEO còn 7 hoặc 14 ký tự; coi như chưa có để sinh lại đầy đủ. */
function repairTruncatedSeoTitle(seoTitle: string, title: string): string {
  const isTruncated = LEGACY_SEO_TITLE_LENGTHS.some(
    (length) => title.trim().length > length && seoTitle.trim() === title.trim().slice(0, length).trim()
  )
  return isTruncated ? generateSeoTitle(title) : seoTitle
}

export function extractInitialArticleState(articleDetail: Article) {
  const vi = articleDetail.translations?.vi
  const en = articleDetail.translations?.en

  const rawViSeoTitle = repairTruncatedSeoTitle(stripSeoSuffix(vi?.seo_title), vi?.title || '')
  const rawEnSeoTitle = repairTruncatedSeoTitle(stripSeoSuffix(en?.seo_title), en?.title || '')

  const values: ArticleFormValues = {
    viTitle: vi?.title || '',
    viSlug: vi?.slug || '',
    viExcerpt: vi?.excerpt || '',
    viContent: vi?.content || '',
    viSeoTitle: rawViSeoTitle,
    viSeoDescription: vi?.seo_description || '',
    viCanonicalUrl: vi?.canonical_url || '',
    viRobots: vi?.robots || 'index, follow',
    viOgTitle: vi?.og_title || '',
    viOgDescription: vi?.og_description || '',

    enTitle: en?.title || '',
    enSlug: en?.slug || '',
    enExcerpt: en?.excerpt || '',
    enContent: en?.content || '',
    enSeoTitle: rawEnSeoTitle,
    enSeoDescription: en?.seo_description || '',
    enCanonicalUrl: en?.canonical_url || '',
    enRobots: en?.robots || 'index, follow',
    enOgTitle: en?.og_title || '',
    enOgDescription: en?.og_description || '',

    categoryId: articleDetail.category_id || articleDetail.category?.id || '',
    departmentId: articleDetail.department_id || '',
    programId: articleDetail.program_id ?? null,
    tagIds: articleDetail.tags?.map((t) => t.id) || [],
    status:
      articleDetail.status === 'SCHEDULED' || articleDetail.status === 'ARCHIVED'
        ? articleDetail.status
        : 'PUBLISHED',
    publishAt: articleDetail.publish_at
      ? dayjs(articleDetail.publish_at).format('YYYY-MM-DDTHH:mm')
      : '',
    expireAt: articleDetail.expire_at
      ? dayjs(articleDetail.expire_at).format('YYYY-MM-DDTHH:mm')
      : '',
    thumbnailKey: articleDetail.thumbnail_object_key || null,
    coverKey: articleDetail.cover_object_key || null,
    isPinned: articleDetail.is_pinned,
  }

  const expectedViSeoTitle = generateSeoTitle(values.viTitle)
  const expectedViSeoDesc = generateSeoDescription(values.viContent, values.viExcerpt)
  const expectedEnSeoTitle = generateSeoTitle(values.enTitle)
  const expectedEnSeoDesc = generateSeoDescription(values.enContent, values.enExcerpt)

  return {
    values,
    isViSeoTitleOverridden:
      Boolean(rawViSeoTitle) && rawViSeoTitle.trim() !== expectedViSeoTitle.trim(),
    isViSeoDescriptionOverridden:
      Boolean(values.viSeoDescription) &&
      values.viSeoDescription.trim() !== expectedViSeoDesc.trim(),
    isEnSeoTitleOverridden:
      Boolean(rawEnSeoTitle) && rawEnSeoTitle.trim() !== expectedEnSeoTitle.trim(),
    isEnSeoDescriptionOverridden:
      Boolean(values.enSeoDescription) &&
      values.enSeoDescription.trim() !== expectedEnSeoDesc.trim(),
  }
}

export function isArticleFormDirty(
  isEditMode: boolean,
  initial: ArticleFormValues | null,
  current: ArticleFormValues
): boolean {
  if (!isEditMode) {
    return current.viTitle.trim().length > 0
  }
  if (!initial) return false

  const isTagsChanged =
    initial.tagIds.length !== current.tagIds.length ||
    !current.tagIds.every((id) => initial.tagIds.includes(id))

  if (isTagsChanged) return true

  if ((initial.departmentId || '') !== (current.departmentId || '')) {
    return true
  }

  const scalarKeys: (keyof Omit<ArticleFormValues, 'tagIds' | 'departmentId'>)[] = [
    'viTitle',
    'viSlug',
    'viExcerpt',
    'viContent',
    'viSeoTitle',
    'viSeoDescription',
    'viCanonicalUrl',
    'viRobots',
    'viOgTitle',
    'viOgDescription',
    'enTitle',
    'enSlug',
    'enExcerpt',
    'enContent',
    'enSeoTitle',
    'enSeoDescription',
    'enCanonicalUrl',
    'enRobots',
    'enOgTitle',
    'enOgDescription',
    'categoryId',
    'status',
    'publishAt',
    'expireAt',
    'thumbnailKey',
    'coverKey',
    'isPinned',
    'programId',
  ]
  return scalarKeys.some((key) => initial[key] !== current[key])
}

export function validateArticleForm(
  values: Pick<
    ArticleFormValues,
    'viTitle' | 'viContent' | 'enTitle' | 'enContent' | 'categoryId' | 'status' | 'publishAt' | 'expireAt'
  >,
  now = dayjs()
): { errors: ArticleFormErrors; messages: string[] } {
  const errors: ArticleFormErrors = {}
  const messages: string[] = []

  if (!values.viTitle.trim()) {
    errors.vi = { ...errors.vi, title: 'Tiêu đề tiếng Việt không được để trống' }
    messages.push('Tiêu đề bài viết Tiếng Việt không được để trống')
  }

  if (!values.categoryId) {
    errors.categoryId = 'Vui lòng chọn danh mục cho bài viết trước khi xuất bản'
    messages.push(errors.categoryId)
  }

  if (!hasMeaningfulHtmlContent(values.viContent)) {
    errors.vi = { ...errors.vi, content: 'Nội dung bài viết Tiếng Việt chưa được soạn thảo' }
    messages.push('Nội dung bài viết Tiếng Việt chưa được soạn thảo')
  }

  if (!values.enTitle.trim()) {
    errors.en = { ...errors.en, title: 'Tiêu đề tiếng Anh không được để trống' }
    messages.push('Tiêu đề bài viết Tiếng Anh không được để trống')
  }

  if (!hasMeaningfulHtmlContent(values.enContent)) {
    errors.en = { ...errors.en, content: 'Nội dung bài viết Tiếng Anh chưa được soạn thảo' }
    messages.push('Nội dung bài viết Tiếng Anh chưa được soạn thảo')
  }

  if (values.status === 'SCHEDULED') {
    if (!values.publishAt) {
      errors.publishAt = 'Vui lòng chọn thời gian lên lịch xuất bản'
      messages.push(errors.publishAt)
    } else if (!dayjs(values.publishAt).isAfter(now)) {
      errors.publishAt = 'Thời gian lên lịch xuất bản phải lớn hơn thời gian hiện tại'
      messages.push(errors.publishAt)
    }
  }

  if (values.expireAt) {
    const selectedExpireTime = dayjs(values.expireAt)
    if (values.status === 'SCHEDULED' && values.publishAt) {
      if (!selectedExpireTime.isAfter(dayjs(values.publishAt))) {
        errors.expireAt = 'Thời gian hết hạn phải lớn hơn thời gian xuất bản dự kiến'
        messages.push(errors.expireAt)
      }
    }
    // Bài đang ẩn thì ngày hết hạn đã qua không còn ý nghĩa, không chặn việc lưu.
    if (values.status !== 'ARCHIVED' && !selectedExpireTime.isAfter(now)) {
      errors.expireAt = 'Thời gian hết hạn phải lớn hơn thời gian hiện tại'
      messages.push(errors.expireAt)
    }
  }

  return { errors, messages }
}

/** Tab ngôn ngữ cần mở để người dùng thấy ô bị lỗi; giữ tab hiện tại nếu tab đó có lỗi hoặc không tab nào lỗi. */
export function tabWithErrors(errors: ArticleFormErrors, current: 'vi' | 'en'): 'vi' | 'en' {
  if (errors[current]) return current
  if (errors.vi) return 'vi'
  if (errors.en) return 'en'
  return current
}

export function buildArticlePayload(
  values: ArticleFormValues,
  options: {
    isDraft: boolean
    canPin?: boolean
    formattedPublishAt: string | null
    formattedExpireAt: string | null
  }
): ArticleCreatePayload {
  return {
    category_id: values.categoryId || null,
    ...(values.departmentId !== undefined ? { department_id: values.departmentId || null } : {}),
    ...(values.programId !== undefined ? { program_id: values.programId } : {}),
    tag_ids: values.tagIds.length > 0 ? values.tagIds : [],
    status: values.status,
    is_draft: options.isDraft,
    publish_at: options.formattedPublishAt,
    expire_at: options.formattedExpireAt,
    thumbnail_object_key: values.thumbnailKey,
    cover_object_key: values.coverKey,
    ...(options.canPin === false ? {} : { is_pinned: values.isPinned }),
    translations: {
      vi: {
        title: values.viTitle.trim(),
        slug: values.viSlug.trim() || undefined,
        excerpt: values.viExcerpt.trim() || undefined,
        content: values.viContent.trim() || null,
        seo_title: values.viSeoTitle.trim() || null,
        seo_description: values.viSeoDescription.trim() || null,
        canonical_url: values.viCanonicalUrl.trim() || null,
        robots: values.viRobots || 'index, follow',
        og_title: values.viOgTitle.trim() || null,
        og_description: values.viOgDescription.trim() || null,
        og_image: values.thumbnailKey,
      },
      en: values.enTitle.trim()
        ? {
            title: values.enTitle.trim(),
            slug: values.enSlug.trim() || undefined,
            excerpt: values.enExcerpt.trim() || undefined,
            content: values.enContent.trim() || null,
            seo_title: values.enSeoTitle.trim() || null,
            seo_description: values.enSeoDescription.trim() || null,
            canonical_url: values.enCanonicalUrl.trim() || null,
            robots: values.enRobots || 'index, follow',
            og_title: values.enOgTitle.trim() || null,
            og_description: values.enOgDescription.trim() || null,
            og_image: values.thumbnailKey,
          }
        : null,
    },
  }
}
