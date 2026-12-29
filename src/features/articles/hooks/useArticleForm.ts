import { useState, useEffect, useRef, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import dayjs from 'dayjs'
import {
  canManageArticle,
  isCollaborator,
  isFacultyAdmin,
  useAuthStore,
} from '@/stores/authStore'
import { departmentService } from '@/features/departments/services/departmentService'
import { programService } from '@/features/programs/services/programService'
import { articleService } from '../services/articleService'
import { generateSeoTitle, generateSeoDescription } from '@/shared/utils/seo'
import type { ArticleCreatePayload, TagSearchItem } from '../types/articles.types'
import { httpClient } from '@/services/http/client'
import {
  buildArticlePayload,
  canHideArticle,
  extractInitialArticleState,
  generateSlug,
  hasMeaningfulHtmlContent,
  isArticleFormDirty,
  tabWithErrors,
  validateArticleForm,
  type ArticleFormErrors,
  type ArticleFormStatus,
  type ArticleFormValues,
} from '../utils/articleFormHelpers'

interface UseArticleFormProps {
  articleId?: string | null
  showDraftsFeature?: boolean
}

export function useArticleForm({ articleId, showDraftsFeature = true }: UseArticleFormProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { user } = useAuthStore()

  const [currentArticleId, setCurrentArticleId] = useState<string | null>(articleId || null)
  const isEditMode = !!currentArticleId
  const [activeTab, setActiveTab] = useState<'vi' | 'en'>('vi')

  const [isTranslatingTitle, setIsTranslatingTitle] = useState(false)
  const [isTranslatingExcerpt, setIsTranslatingExcerpt] = useState(false)
  const [isTranslatingContent, setIsTranslatingContent] = useState(false)

  const [isViSeoTitleOverridden, setIsViSeoTitleOverridden] = useState(false)
  const [isViSeoDescriptionOverridden, setIsViSeoDescriptionOverridden] = useState(false)
  const [isEnSeoTitleOverridden, setIsEnSeoTitleOverridden] = useState(false)
  const [isEnSeoDescriptionOverridden, setIsEnSeoDescriptionOverridden] = useState(false)

  const initialValuesRef = useRef<ArticleFormValues | null>(null)

  // Tiếng Việt
  const [viTitle, setViTitle] = useState('')
  const [viSlug, setViSlug] = useState('')
  const [viExcerpt, setViExcerpt] = useState('')
  const [viContent, setViContent] = useState('')
  const [viSeoTitle, setViSeoTitle] = useState('')
  const [viSeoDescription, setViSeoDescription] = useState('')
  const [viCanonicalUrl, setViCanonicalUrl] = useState('')
  const [viRobots, setViRobots] = useState('index, follow')
  const [viOgTitle, setViOgTitle] = useState('')
  const [viOgDescription, setViOgDescription] = useState('')
  const [isCheckingViSlug, setIsCheckingViSlug] = useState(false)

  // Tiếng Anh
  const [enTitle, setEnTitle] = useState('')
  const [enSlug, setEnSlug] = useState('')
  const [enExcerpt, setEnExcerpt] = useState('')
  const [enContent, setEnContent] = useState('')
  const [enSeoTitle, setEnSeoTitle] = useState('')
  const [enSeoDescription, setEnSeoDescription] = useState('')
  const [enCanonicalUrl, setEnCanonicalUrl] = useState('')
  const [enRobots, setEnRobots] = useState('index, follow')
  const [enOgTitle, setEnOgTitle] = useState('')
  const [enOgDescription, setEnOgDescription] = useState('')
  const [isCheckingEnSlug, setIsCheckingEnSlug] = useState(false)

  // SEO Focus Keywords (chỉ lưu local để phân tích)
  const [viFocusKeyword, setViFocusKeyword] = useState('')
  const [enFocusKeyword, setEnFocusKeyword] = useState('')

  // Cấu hình chung
  const isCollab = isCollaborator(user)
  const isFaculty = isFacultyAdmin(user)
  const [categoryId, setCategoryIdState] = useState('')
  const [departmentId, setDepartmentId] = useState<string>(() => user?.department_id || '')
  const [programId, setProgramId] = useState<string | null>(null)
  const [tagIds, setTagIds] = useState<string[]>([])
  const [status, setStatus] = useState<ArticleFormStatus>('PUBLISHED')
  const [publishAt, setPublishAt] = useState('')
  const [expireAt, setExpireAt] = useState('')
  const [thumbnailKey, setThumbnailKey] = useState<string | null>(null)
  const [coverKey, setCoverKey] = useState<string | null>(null)
  const [isPinned, setIsPinned] = useState(false)

  const [isDraftsModalOpen, setIsDraftsModalOpen] = useState(false)
  const [backConfirmMode, setBackConfirmMode] = useState<'discard' | 'draft' | null>(null)
  const [errors, setErrors] = useState<ArticleFormErrors>({})

  const searchPrograms = useCallback(async (search: string) => {
    const result = await programService.list({
      search: search.trim() || undefined,
      department_id: isFaculty ? undefined : departmentId || undefined,
    })
    return result.items.map(({ id, name, code }) => ({ id, label: code ? `${name} (${code})` : name }))
  }, [departmentId, isFaculty])

  // Event-driven SEO sync handlers
  const handleSetViTitle = (val: string) => {
    setViTitle(val)
    if (!isViSeoTitleOverridden) setViSeoTitle(generateSeoTitle(val))
    if (val.trim()) setErrors((prev) => ({ ...prev, vi: { ...prev.vi, title: undefined } }))
  }

  const handleSetEnTitle = (val: string) => {
    setEnTitle(val)
    if (!isEnSeoTitleOverridden) setEnSeoTitle(generateSeoTitle(val))
  }

  const handleSetViExcerpt = (val: string) => {
    setViExcerpt(val)
    if (!isViSeoDescriptionOverridden) setViSeoDescription(generateSeoDescription(viContent, val))
  }

  const handleSetViContent = (val: string) => {
    setViContent(val)
    if (!isViSeoDescriptionOverridden) setViSeoDescription(generateSeoDescription(val, viExcerpt))
    if (hasMeaningfulHtmlContent(val)) {
      setErrors((prev) => ({ ...prev, vi: { ...prev.vi, content: undefined } }))
    }
  }

  const handleSetEnExcerpt = (val: string) => {
    setEnExcerpt(val)
    if (!isEnSeoDescriptionOverridden) setEnSeoDescription(generateSeoDescription(enContent, val))
  }

  const handleSetEnContent = (val: string) => {
    setEnContent(val)
    if (!isEnSeoDescriptionOverridden) setEnSeoDescription(generateSeoDescription(val, enExcerpt))
    if (hasMeaningfulHtmlContent(val)) {
      setErrors((prev) => ({ ...prev, en: { ...prev.en, content: undefined } }))
    }
  }

  const setCategoryId = (val: string) => {
    setCategoryIdState(val)
    if (val) setErrors((prev) => ({ ...prev, categoryId: undefined }))
  }

  const { data: draftsCountData } = useQuery({
    queryKey: ['my-drafts-count'],
    queryFn: articleService.countMyDrafts,
  })
  const draftCount = draftsCountData?.count || 0

  const { data: activeCategories = [], isLoading: isCategoriesLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: articleService.listCategories,
  })
  const categoryIds = isFaculty ? user?.article_category_ids : null
  const categories = categoryIds == null
    ? activeCategories
    : activeCategories.filter(({ id }) => categoryIds.includes(id))

  const { data: tags = [], isLoading: isTagsLoading } = useQuery({
    queryKey: ['tags', 'all'],
    queryFn: articleService.listTags,
  })

  const { data: departmentPage } = useQuery({
    queryKey: ['departments-for-article-form'],
    queryFn: () => departmentService.list({ page: 1, page_size: 200, is_active: true }),
    enabled: !isCollab,
  })
  const departments = departmentPage?.items || []

  const { data: articleDetail, isLoading: isLoadingDetail } = useQuery({
    queryKey: ['articles', currentArticleId],
    queryFn: () => articleService.getDetail(currentArticleId!),
    enabled: isEditMode,
  })

  // Sync state with article detail in Edit Mode
  useEffect(() => {
    if (!isEditMode || !articleDetail) return
    const syncTimer = setTimeout(() => {
      const canEdit = canManageArticle(user, articleDetail)
      if (user && !canEdit) {
        toast.error('Bạn không có quyền chỉnh sửa bài viết này.')
        navigate('/articles')
        return
      }

      const extracted = extractInitialArticleState(articleDetail)
      const v = extracted.values

      setViTitle(v.viTitle)
      setViSlug(v.viSlug)
      setViExcerpt(v.viExcerpt)
      setViContent(v.viContent)
      setViSeoTitle(v.viSeoTitle)
      setViSeoDescription(v.viSeoDescription)
      setViCanonicalUrl(v.viCanonicalUrl)
      setViRobots(v.viRobots)
      setViOgTitle(v.viOgTitle)
      setViOgDescription(v.viOgDescription)

      setEnTitle(v.enTitle)
      setEnSlug(v.enSlug)
      setEnExcerpt(v.enExcerpt)
      setEnContent(v.enContent)
      setEnSeoTitle(v.enSeoTitle)
      setEnSeoDescription(v.enSeoDescription)
      setEnCanonicalUrl(v.enCanonicalUrl)
      setEnRobots(v.enRobots)
      setEnOgTitle(v.enOgTitle)
      setEnOgDescription(v.enOgDescription)

      setIsViSeoTitleOverridden(extracted.isViSeoTitleOverridden)
      setIsViSeoDescriptionOverridden(extracted.isViSeoDescriptionOverridden)
      setIsEnSeoTitleOverridden(extracted.isEnSeoTitleOverridden)
      setIsEnSeoDescriptionOverridden(extracted.isEnSeoDescriptionOverridden)

      setCategoryIdState(v.categoryId)
      setDepartmentId(v.departmentId || (isFaculty && user?.department_id ? user.department_id : ''))
      setProgramId(v.programId ?? null)
      setTagIds(v.tagIds)
      setStatus(v.status)
      setPublishAt(v.publishAt)
      setExpireAt(v.expireAt)
      setThumbnailKey(v.thumbnailKey)
      setCoverKey(v.coverKey)
      setIsPinned(isCollab ? false : v.isPinned)

      initialValuesRef.current = {
        ...v,
        departmentId: isCollab ? undefined : v.departmentId || (isFaculty && user?.department_id ? user.department_id : ''),
        isPinned: isCollab ? false : v.isPinned,
      }
    }, 0)
    return () => clearTimeout(syncTimer)
  }, [isEditMode, articleDetail, navigate, user, isCollab, isFaculty])

  // Debounce check slug - Tiếng Việt
  useEffect(() => {
    const trimmedTitle = viTitle.trim()
    if (!trimmedTitle) {
      const clearTimer = setTimeout(() => setViSlug(''), 0)
      return () => clearTimeout(clearTimer)
    }

    const rawSlug = generateSlug(trimmedTitle)
    const origVi = articleDetail?.translations?.vi
    if (
      isEditMode &&
      origVi &&
      (trimmedTitle === (origVi.title || '').trim() || rawSlug === origVi.slug)
    ) {
      const resetTimer = setTimeout(() => setViSlug(origVi.slug), 0)
      return () => clearTimeout(resetTimer)
    }

    const timer = setTimeout(async () => {
      setIsCheckingViSlug(true)
      try {
        const res = await articleService.checkSlug(rawSlug)
        setViSlug(res.suggested_slug)
      } catch (err) {
        console.error(err)
        setViSlug(rawSlug)
      } finally {
        setIsCheckingViSlug(false)
      }
    }, 500)

    return () => clearTimeout(timer)
  }, [viTitle, isEditMode, articleDetail])

  // Debounce check slug - Tiếng Anh
  useEffect(() => {
    const trimmedTitle = enTitle.trim()
    if (!trimmedTitle) {
      const clearTimer = setTimeout(() => setEnSlug(''), 0)
      return () => clearTimeout(clearTimer)
    }

    const rawSlug = generateSlug(trimmedTitle)
    const origEn = articleDetail?.translations?.en
    if (
      isEditMode &&
      origEn &&
      (trimmedTitle === (origEn.title || '').trim() || rawSlug === origEn.slug)
    ) {
      const resetTimer = setTimeout(() => setEnSlug(origEn.slug), 0)
      return () => clearTimeout(resetTimer)
    }

    const timer = setTimeout(async () => {
      setIsCheckingEnSlug(true)
      try {
        const res = await articleService.checkSlug(rawSlug)
        setEnSlug(res.suggested_slug)
      } catch (err) {
        console.error(err)
        setEnSlug(rawSlug)
      } finally {
        setIsCheckingEnSlug(false)
      }
    }, 500)

    return () => clearTimeout(timer)
  }, [enTitle, isEditMode, articleDetail])

  const translateField = async (options: {
    endpoint: string
    body: Record<string, unknown>
    setLoading: (busy: boolean) => void
    loadingMsg: string
    successMsg: string
    errorMsg: string
    onApply: (translated: string) => void
  }) => {
    options.setLoading(true)
    const translateToast = toast.loading(options.loadingMsg)
    try {
      const res = await httpClient.post<Record<string, string>>(options.endpoint, options.body, {
        timeout: 60000,
      })
      if (res.data?.en) {
        options.onApply(res.data.en)
        toast.success(options.successMsg, { id: translateToast })
      } else {
        toast.error('Không nhận được bản dịch từ hệ thống.', { id: translateToast })
      }
    } catch (err) {
      console.error(err)
      toast.error(options.errorMsg, { id: translateToast })
    } finally {
      options.setLoading(false)
    }
  }

  const handleTranslateTitle = async () => {
    if (!viTitle.trim()) {
      toast.error('Vui lòng nhập Tiêu đề bài viết Tiếng Việt trước khi dịch.')
      return
    }
    await translateField({
      endpoint: '/translation',
      body: { text: viTitle, target_languages: ['en'], context: 'article_title' },
      setLoading: setIsTranslatingTitle,
      loadingMsg: 'Đang dịch tiêu đề sang Tiếng Anh...',
      successMsg: 'Dịch tiêu đề thành công!',
      errorMsg: 'Dịch tiêu đề thất bại.',
      onApply: handleSetEnTitle,
    })
  }

  const handleTranslateExcerpt = async () => {
    if (!viExcerpt.trim()) {
      toast.error('Vui lòng nhập Tóm tắt bài viết Tiếng Việt trước khi dịch.')
      return
    }
    await translateField({
      endpoint: '/translation',
      body: { text: viExcerpt, target_languages: ['en'], context: 'article_summary' },
      setLoading: setIsTranslatingExcerpt,
      loadingMsg: 'Đang dịch tóm tắt ngắn sang Tiếng Anh...',
      successMsg: 'Dịch tóm tắt ngắn thành công!',
      errorMsg: 'Dịch tóm tắt ngắn thất bại.',
      onApply: handleSetEnExcerpt,
    })
  }

  const handleTranslateContent = async () => {
    if (!hasMeaningfulHtmlContent(viContent)) {
      toast.error('Vui lòng nhập Nội dung bài viết Tiếng Việt trước khi dịch.')
      return
    }
    await translateField({
      endpoint: '/translation/html',
      body: { html: viContent, target_languages: ['en'], context: 'article_content' },
      setLoading: setIsTranslatingContent,
      loadingMsg: 'Đang dịch nội dung sang Tiếng Anh...',
      successMsg: 'Dịch nội dung bài viết thành công!',
      errorMsg: 'Dịch nội dung bài viết thất bại.',
      onApply: handleSetEnContent,
    })
  }

  const saveMutation = useMutation({
    mutationFn: async (payload: ArticleCreatePayload) =>
      currentArticleId ? articleService.update(currentArticleId, payload) : articleService.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['articles'] })
      queryClient.invalidateQueries({ queryKey: ['article-stats'] })
      queryClient.invalidateQueries({ queryKey: ['my-drafts-count'] })
      queryClient.invalidateQueries({ queryKey: ['my-drafts'] })
    },
    onError: (err: unknown) => {
      const errorObj = err as { response?: { data?: { error?: { message?: string } } } }
      toast.error(errorObj?.response?.data?.error?.message || 'Không thể lưu thông tin bài viết')
    },
  })

  const handleCreateTag = async (name: string) => {
    try {
      const colors = ['#E91E63', '#9C27B0', '#673AB7', '#3F51B5', '#2196F3', '#00BCD4', '#009688', '#4CAF50', '#FF9800', '#FF5722']
      const randomColor = colors[Math.floor(Math.random() * colors.length)]

      const newTag = await articleService.createTag({
        color: randomColor,
        is_active: true,
        translations: {
          vi: { name, slug: generateSlug(name), description: 'Tạo nhanh từ bài viết' },
        },
      })

      queryClient.setQueryData(['tags', 'all'], (oldTags: TagSearchItem[] | undefined) => {
        const list = Array.isArray(oldTags) ? oldTags : []
        return [...list, newTag]
      })

      toast.success(`Đã tạo nhanh thẻ tag "${name}" thành công!`)
      const labelName = newTag.translations?.vi?.name || newTag.name || name
      return { id: newTag.id, label: labelName, color: newTag.color }
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { error?: { message?: string } } } }
      toast.error(errorObj?.response?.data?.error?.message || 'Không thể tạo nhanh thẻ tag mới.')
      throw err
    }
  }

  const handleSelectDraft = (draftId: string) => {
    setIsDraftsModalOpen(false)
    setCurrentArticleId(draftId)
  }

  const currentValues: ArticleFormValues = {
    viTitle,
    viSlug,
    viExcerpt,
    viContent,
    viSeoTitle,
    viSeoDescription,
    viCanonicalUrl,
    viRobots,
    viOgTitle,
    viOgDescription,
    enTitle,
    enSlug,
    enExcerpt,
    enContent,
    enSeoTitle,
    enSeoDescription,
    enCanonicalUrl,
    enRobots,
    enOgTitle,
    enOgDescription,
    categoryId,
    departmentId: isCollab ? undefined : departmentId || null,
    programId,
    tagIds,
    status,
    publishAt,
    expireAt,
    thumbnailKey,
    coverKey,
    isPinned: isCollab ? false : isPinned,
  }

  const isFormDirty = () => isArticleFormDirty(isEditMode, initialValuesRef.current, currentValues)

  const validateForm = (showToast = false): boolean => {
    const { errors: nextErrors, messages } = validateArticleForm(currentValues)
    if (showToast) {
      messages.forEach((msg) => toast.error(msg))
    }
    setErrors(nextErrors)
    setActiveTab((tab) => tabWithErrors(nextErrors, tab))
    return Object.keys(nextErrors).length === 0
  }

  const handleSaveDraft = (callback?: () => void) => {
    if (!viTitle.trim()) {
      toast.error('Tiêu đề bài viết Tiếng Việt không được để trống khi lưu nháp')
      return
    }

    let formattedPublishAt: string | null = null
    if (status === 'SCHEDULED' && publishAt) {
      const selectedPublishTime = dayjs(publishAt)
      if (!selectedPublishTime.isAfter(dayjs())) {
        toast.error('Thời gian lên lịch xuất bản phải lớn hơn thời gian hiện tại')
        return
      }
      formattedPublishAt = selectedPublishTime.toISOString()
    }

    let formattedExpireAt: string | null = null
    if (expireAt) {
      const selectedExpireTime = dayjs(expireAt)
      if (status === 'SCHEDULED' && publishAt && !selectedExpireTime.isAfter(dayjs(publishAt))) {
        toast.error('Thời gian hết hạn phải lớn hơn thời gian xuất bản dự kiến')
        return
      }
      if (!selectedExpireTime.isAfter(dayjs())) {
        toast.error('Thời gian hết hạn phải lớn hơn thời gian hiện tại')
        return
      }
      formattedExpireAt = selectedExpireTime.toISOString()
    }

    const payload = buildArticlePayload(currentValues, {
      isDraft: true,
      canPin: !isCollab,
      formattedPublishAt,
      formattedExpireAt,
    })

    saveMutation.mutate(payload, {
      onSuccess: (data) => {
        toast.success('Đã lưu bản nháp thành công!')
        if (!isEditMode && data?.id) setCurrentArticleId(data.id)
        if (callback) callback()
      },
    })
  }

  const handleBackWithDraft = () => {
    if (!showDraftsFeature) {
      setBackConfirmMode('discard')
      return
    }
    if (!viTitle.trim()) {
      navigate('/articles')
      return
    }
    setBackConfirmMode('draft')
  }

  const confirmBackDiscard = () => {
    setBackConfirmMode(null)
    navigate('/articles')
  }

  const confirmBackSaveDraft = () => {
    setBackConfirmMode(null)
    handleSaveDraft(() => navigate('/articles'))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!validateForm(true)) return

    const payload = buildArticlePayload(currentValues, {
      isDraft: false,
      canPin: !isCollab,
      formattedPublishAt: status === 'SCHEDULED' ? dayjs(publishAt).toISOString() : null,
      formattedExpireAt: expireAt ? dayjs(expireAt).toISOString() : null,
    })

    saveMutation.mutate(payload, {
      onSuccess: () => {
        toast.success(
          isEditMode && !articleDetail?.is_draft
            ? 'Cập nhật bài viết thành công!'
            : status === 'ARCHIVED'
              ? 'Đã lưu bài viết ở trạng thái ẩn!'
              : 'Xuất bản bài viết thành công!'
        )
        navigate('/articles')
      },
    })
  }

  const isFormDisabled = saveMutation.isPending || (isEditMode && isLoadingDetail)

  return {
    currentArticleId,
    setCurrentArticleId,
    isEditMode,
    activeTab,
    setActiveTab,
    isTranslatingTitle,
    isTranslatingExcerpt,
    isTranslatingContent,
    isViSeoTitleOverridden,
    setIsViSeoTitleOverridden,
    isViSeoDescriptionOverridden,
    setIsViSeoDescriptionOverridden,
    isEnSeoTitleOverridden,
    setIsEnSeoTitleOverridden,
    isEnSeoDescriptionOverridden,
    setIsEnSeoDescriptionOverridden,
    viFocusKeyword,
    setViFocusKeyword,
    enFocusKeyword,
    setEnFocusKeyword,
    viTitle,
    setViTitle: handleSetViTitle,
    viSlug,
    setViSlug,
    viExcerpt,
    setViExcerpt: handleSetViExcerpt,
    viContent,
    setViContent: handleSetViContent,
    viSeoTitle,
    setViSeoTitle,
    viSeoDescription,
    setViSeoDescription,
    viCanonicalUrl,
    setViCanonicalUrl,
    viRobots,
    setViRobots,
    viOgTitle,
    setViOgTitle,
    viOgDescription,
    setViOgDescription,
    isCheckingViSlug,
    enTitle,
    setEnTitle: handleSetEnTitle,
    enSlug,
    setEnSlug,
    enExcerpt,
    setEnExcerpt: handleSetEnExcerpt,
    enContent,
    setEnContent: handleSetEnContent,
    enSeoTitle,
    setEnSeoTitle,
    enSeoDescription,
    setEnSeoDescription,
    enCanonicalUrl,
    setEnCanonicalUrl,
    enRobots,
    setEnRobots,
    enOgTitle,
    setEnOgTitle,
    enOgDescription,
    setEnOgDescription,
    isCheckingEnSlug,
    categoryId,
    setCategoryId,
    departmentId,
    setDepartmentId,
    programId,
    setProgramId,
    searchPrograms,
    departments,
    lockDepartment: isFaculty && departments.length <= 1,
    hideDepartment: isCollab,
    canPin: !isCollab,
    tagIds,
    setTagIds,
    status,
    setStatus,
    canHide: canHideArticle(articleDetail),
    publishAt,
    setPublishAt,
    expireAt,
    setExpireAt,
    thumbnailKey,
    setThumbnailKey,
    coverKey,
    setCoverKey,
    isPinned,
    setIsPinned,
    isDraftsModalOpen,
    setIsDraftsModalOpen,
    draftCount,
    errors,
    categories,
    isCategoriesLoading,
    tags,
    isTagsLoading,
    articleDetail,
    isLoadingDetail,
    handleTranslateTitle,
    handleTranslateExcerpt,
    handleTranslateContent,
    saveMutation,
    handleCreateTag,
    handleSelectDraft,
    isFormDirty,
    validateForm,
    handleSaveDraft,
    handleBackWithDraft,
    backConfirmMode,
    setBackConfirmMode,
    confirmBackDiscard,
    confirmBackSaveDraft,
    handleSubmit,
    isFormDisabled,
  }
}
