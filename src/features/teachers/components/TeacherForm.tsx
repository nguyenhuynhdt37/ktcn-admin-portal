/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useRef, useMemo, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useLocation, useNavigate } from 'react-router'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription
} from '@/shared/components/ui/form'
import { Input } from '@/shared/components/ui/input'
import { Textarea } from '@/shared/components/ui/textarea'
import { Switch } from '@/shared/components/ui/switch'
import { Button } from '@/shared/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/shared/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/shared/components/ui/card'
import { CmsEditor } from '@/shared/components/CmsEditor'
import { toast } from 'sonner'
import { ArrowLeft, Save, Camera, Loader2, Trash, GraduationCap, Globe, Languages } from 'lucide-react'
import { teacherService } from '../services/teacherService'
import { departmentService } from '@/features/departments/services/departmentService'
import { positionService } from '@/features/positions/services/positionService'
import { getMediaUrl } from '@/features/articles/utils/media'
import { isValidWebsiteUrl, validateImageFile } from '@/shared/utils/security'
import { httpClient } from '@/services/http/client'
import { ConfirmDialog } from '@/shared/components/ConfirmDialog'
import { isFacultyAdmin, useAuthStore } from '@/stores/authStore'
import { cn } from '@/lib/utils'

// 1. Zod Schema
const translationSchema = z.object({
  biography: z.string().optional().or(z.literal('')),
  research_interests: z.string().trim().max(1000, { message: 'Hướng nghiên cứu không vượt quá 1000 ký tự' }).optional().or(z.literal('')),
})

const teacherFormSchema = z.object({
  department_id: z.string().min(1, { message: 'Vui lòng chọn Bộ môn' }),
  position_id: z.string().min(1, { message: 'Vui lòng chọn Chức vụ chính' }),
  academic_title_id: z.string().nullable().optional().or(z.literal('')),
  degree_id: z.string().nullable().optional().or(z.literal('')),
  full_name: z.string()
    .trim()
    .min(1, { message: 'Họ và tên là bắt buộc' })
    .max(150, { message: 'Họ và tên không vượt quá 150 ký tự' }),
  // Không bắt buộc: hồ sơ nhập hàng loạt chưa có tên tiếng Anh vẫn phải sửa và lưu được.
  english_name: z.string()
    .trim()
    .max(150, { message: 'Tên tiếng Anh không vượt quá 150 ký tự' }),
  avatar_object_key: z.string().min(1, { message: 'Vui lòng tải lên ảnh đại diện' }),
  email: z.string()
    .trim()
    .max(100, { message: 'Email liên hệ không vượt quá 100 ký tự' })
    .email({ message: 'Địa chỉ email không hợp lệ' })
    .nullable()
    .optional()
    .or(z.literal('')),
  phone: z.string()
    .trim()
    .max(50, { message: 'Số điện thoại không vượt quá 50 ký tự' })
    .nullable()
    .optional()
    .or(z.literal('')),
  website: z.string()
    .trim()
    .max(255, { message: 'Địa chỉ website cá nhân không vượt quá 255 ký tự' })
    .refine(
      (val) => !val || isValidWebsiteUrl(val),
      { message: 'Đường dẫn website không đúng định dạng' }
    )
    .nullable()
    .optional()
    .or(z.literal('')),
  office: z.string()
    .trim()
    .max(150, { message: 'Văn phòng làm việc không vượt quá 150 ký tự' })
    .nullable()
    .optional()
    .or(z.literal('')),
  // Trên form là vị trí tính từ 1 (1 = đứng đầu đơn vị); backend lưu từ 0.
  sort_order: z.preprocess(
    (val) => (val === '' ? 1 : Number(val)),
    z.number().int({ message: 'Vị trí hiển thị phải là số nguyên' }).min(1, { message: 'Vị trí hiển thị phải từ 1 trở lên' })
  ),
  is_active: z.boolean().default(true),
  translations: z.object({
    vi: translationSchema,
    en: translationSchema,
  })
})

type TeacherFormValues = z.infer<typeof teacherFormSchema>

const teacherFormResolver = zodResolver(teacherFormSchema)

interface TeacherFormProps {
  teacherId: string | null
}

// Hàm map dữ liệu Backend trả về -> Form Values
function mapBackendToForm(detail: any): TeacherFormValues {
  return {
    department_id: detail.department_id || '',
    position_id: detail.position_id || '',
    academic_title_id: detail.academic_title_id || '',
    degree_id: detail.degree_id || '',
    full_name: detail.full_name || '',
    english_name: detail.english_name || '',
    avatar_object_key: detail.avatar_object_key || '',
    email: detail.email || '',
    phone: detail.phone || '',
    website: detail.website || '',
    office: detail.office || '',
    sort_order: (detail.sort_order || 0) + 1,
    is_active: detail.is_active !== undefined ? detail.is_active : true,
    translations: {
      vi: {
        biography: detail.translations?.vi?.biography || detail.biography || '',
        research_interests: detail.translations?.vi?.research_interests || detail.research_interests || '',
      },
      en: {
        biography: detail.translations?.en?.biography || '',
        research_interests: detail.translations?.en?.research_interests || '',
      }
    }
  }
}

// Form values mặc định cho màn tạo mới (Create)
function getCreateDefaultValues(): TeacherFormValues {
  return {
    department_id: '',
    position_id: '',
    academic_title_id: '',
    degree_id: '',
    full_name: '',
    english_name: '',
    avatar_object_key: '',
    email: '',
    phone: '',
    website: '',
    office: '',
    sort_order: 1,
    is_active: true,
    translations: {
      vi: { biography: '', research_interests: '' },
      en: { biography: '', research_interests: '' }
    }
  }
}

// Component Container: Load dependencies, load detail, mapping dữ liệu và quản lý trạng thái loading chung
export function TeacherForm({ teacherId }: TeacherFormProps) {
  const isEditMode = !!teacherId
  const user = useAuthStore((s) => s.user)
  const isFaculty = isFacultyAdmin(user)

  // 1. Fetch chi tiết giảng viên nếu ở chế độ Edit
  // Form chỉ nạp giá trị một lần lúc mở, nên phải chờ dữ liệu mới nhất: vị trí hiển thị
  // của người này có thể đã đổi khi người khác trong đơn vị được sắp xếp lại.
  const { data: teacherDetail, isFetching: isLoadingDetail } = useQuery({
    queryKey: ['teachers', teacherId],
    queryFn: () => teacherService.getDetail(teacherId!),
    enabled: isEditMode,
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })

  // 2. Fetch danh sách bộ môn
  const { data: departmentData, isLoading: isLoadingDepts } = useQuery({
    queryKey: ['departments-active'],
    queryFn: () => departmentService.list({ is_active: true, page_size: 100 }),
  })

  // 3. Fetch danh sách chức vụ
  const { data: positionData, isLoading: isLoadingPositions } = useQuery({
    queryKey: ['positions-active'],
    queryFn: () => positionService.list({ is_active: true, page_size: 100 }),
  })

  // 4. Fetch danh sách học hàm
  const { data: rawAcademicTitles = [], isLoading: isLoadingTitles } = useQuery({
    queryKey: ['academic-titles-active'],
    queryFn: () => teacherService.getAcademicTitles(),
  })

  // 5. Fetch danh sách học vị
  const { data: rawDegrees = [], isLoading: isLoadingDegrees } = useQuery({
    queryKey: ['degrees-active'],
    queryFn: () => teacherService.getDegrees(),
  })

  // Xử lý nạp bản ghi hiện tại của giảng viên vào danh sách danh mục nếu bản ghi đó không active (tránh select rỗng)
  const departments = useMemo(() => {
    const items = departmentData?.items || []
    if (isEditMode && teacherDetail?.department_id) {
      const hasDept = items.some((d) => d.id === teacherDetail.department_id)
      if (!hasDept) {
        const name = teacherDetail.department?.name || `Bộ môn (ID: ${teacherDetail.department_id.substring(0, 8)})`
        return [...items, {
          id: teacherDetail.department_id,
          name: `${name} (Chưa kích hoạt hoặc lưu trữ)`,
          thumbnail_object_key: '',
          phone: '',
          email: '',
          website: '',
          office: '',
          sort_order: 99,
          is_active: false
        } as any]
      }
    }
    return items
  }, [departmentData, isEditMode, teacherDetail])

  const positions = useMemo(() => {
    const items = positionData?.items || []
    if (isEditMode && teacherDetail?.position_id) {
      const hasPos = items.some((p) => p.id === teacherDetail.position_id)
      if (!hasPos) {
        const name = teacherDetail.position?.name || `Chức vụ (ID: ${teacherDetail.position_id.substring(0, 8)})`
        return [...items, {
          id: teacherDetail.position_id,
          name: `${name} (Chưa kích hoạt hoặc lưu trữ)`,
          sort_order: 99,
          is_active: false
        } as any]
      }
    }
    return items
  }, [positionData, isEditMode, teacherDetail])

  const academicTitles = useMemo(() => {
    const items = rawAcademicTitles || []
    if (isEditMode && teacherDetail?.academic_title_id) {
      const hasTitle = items.some((t) => t.id === teacherDetail.academic_title_id)
      if (!hasTitle) {
        const name = teacherDetail.academic_title || `Học hàm (ID: ${teacherDetail.academic_title_id.substring(0, 8)})`
        return [...items, {
          id: teacherDetail.academic_title_id,
          name: `${name} (Chưa kích hoạt hoặc lưu trữ)`,
          abbreviation: '',
          sort_order: 99,
          is_active: false
        }]
      }
    }
    return items
  }, [rawAcademicTitles, isEditMode, teacherDetail])

  const degrees = useMemo(() => {
    const items = rawDegrees || []
    if (isEditMode && teacherDetail?.degree_id) {
      const hasDegree = items.some((d) => d.id === teacherDetail.degree_id)
      if (!hasDegree) {
        const name = teacherDetail.degree || `Học vị (ID: ${teacherDetail.degree_id.substring(0, 8)})`
        return [...items, {
          id: teacherDetail.degree_id,
          name: `${name} (Chưa kích hoạt hoặc lưu trữ)`,
          abbreviation: '',
          sort_order: 99,
          is_active: false
        }]
      }
    }
    return items
  }, [rawDegrees, isEditMode, teacherDetail])

  const isLoadingData = isLoadingDepts || isLoadingPositions || isLoadingTitles || isLoadingDegrees || (isEditMode && isLoadingDetail)

  if (isLoadingData) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
        <p className="text-xs text-muted-foreground animate-pulse font-medium">Đang tải dữ liệu giảng viên...</p>
      </div>
    )
  }

  // Thực hiện mapping tập trung Backend -> Form
  const defaultDepartmentId =
    isFaculty && user?.department_id && departments.some((d) => d.id === user.department_id)
      ? user.department_id
      : isFaculty && departments.length === 1
        ? departments[0].id
        : ''
  const initialValues = isEditMode && teacherDetail
    ? mapBackendToForm(teacherDetail)
    : { ...getCreateDefaultValues(), department_id: defaultDepartmentId }

  return (
    <TeacherFormInner
      initialValues={initialValues}
      departments={departments}
      lockDepartment={isFaculty && departments.length === 1}
      positions={positions}
      academicTitles={academicTitles}
      degrees={degrees}
      teacherId={teacherId}
    />
  )
}

interface TeacherFormInnerProps {
  initialValues: TeacherFormValues
  departments: any[]
  lockDepartment?: boolean
  positions: any[]
  academicTitles: any[]
  degrees: any[]
  teacherId: string | null
}

// Hàm map từ Form Values -> Payload submit Backend
function mapFormToPayload(values: TeacherFormValues) {
  return {
    department_id: values.department_id,
    position_id: values.position_id,
    academic_title_id: values.academic_title_id || null,
    degree_id: values.degree_id || null,
    full_name: values.full_name.trim(),
    english_name: values.english_name.trim() || null,
    avatar_object_key: values.avatar_object_key,
    email: values.email ? values.email.trim() : null,
    phone: values.phone ? values.phone.trim() : null,
    website: values.website ? values.website.trim() : null,
    office: values.office ? values.office.trim() : null,
    sort_order: values.sort_order - 1,
    is_active: values.is_active,
    translations: {
      vi: {
        biography: values.translations.vi.biography?.trim() || null,
        research_interests: values.translations.vi.research_interests?.trim() || null,
      },
      en: {
        biography: values.translations.en.biography?.trim() || null,
        research_interests: values.translations.en.research_interests?.trim() || null,
      }
    }
  }
}

// Component hiển thị chính: Khởi tạo React Hook Form một lần duy nhất bằng defaultValues đã load đầy đủ
function TeacherFormInner({
  initialValues,
  departments,
  lockDepartment = false,
  positions,
  academicTitles,
  degrees,
  teacherId
}: TeacherFormInnerProps) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const location = useLocation()

  // Quay về đúng danh sách đang xem trước đó (giữ bộ lọc, trang, sắp xếp). Nếu mở form
  // bằng đường dẫn trực tiếp thì về danh sách của đơn vị mà hồ sơ này thuộc về.
  const backToList = (departmentId?: string | null) => {
    const listSearch = (location.state as { listSearch?: string } | null)?.listSearch
    if (listSearch) {
      navigate(`/teachers?${listSearch}`)
    } else if (departmentId) {
      navigate(`/teachers?department_id=${encodeURIComponent(departmentId)}`)
    } else {
      navigate('/teachers')
    }
  }

  const fileInputRef = useRef<HTMLInputElement>(null)
  
  const [avatarUploading, setAvatarUploading] = useState(false)
  const [localAvatarUrl, setLocalAvatarUrl] = useState<string | null>(null)
  const localAvatarUrlRef = useRef<string | null>(null)

  useEffect(() => {
    return () => {
      if (localAvatarUrlRef.current) URL.revokeObjectURL(localAvatarUrlRef.current)
    }
  }, [])
  const [activeTab, setActiveTab] = useState<'vi' | 'en'>('vi')
  
  // Trạng thái loading cho các nút dịch tự động riêng lẻ
  const [isTranslatingName, setIsTranslatingName] = useState(false)
  const [isTranslatingInterests, setIsTranslatingInterests] = useState(false)
  const [isTranslatingBiography, setIsTranslatingBiography] = useState(false)

  const isEditMode = !!teacherId

  const form: any = useForm<TeacherFormValues>({
    resolver: teacherFormResolver,
    reValidateMode: 'onBlur',
    defaultValues: initialValues
  })

  // Watch avatar key
  const avatarKey = form.watch('avatar_object_key')
  const avatarPreview = localAvatarUrl || (avatarKey ? getMediaUrl(avatarKey) : null)

  // Xử lý tự động dịch Tên tiếng Anh (Text) từ full_name
  const handleTranslateEnglishName = async () => {
    const fullName = form.getValues('full_name')?.trim()
    if (!fullName) {
      toast.error('Vui lòng điền Họ và tên Tiếng Việt trước khi dịch.')
      return
    }

    setIsTranslatingName(true)
    try {
      const res = await httpClient.post<Record<string, string>>('/translation', {
        text: fullName,
        target_languages: ['en'],
        context: 'english_name'
      }, { timeout: 60000 })
      if (res.data?.en) {
        form.setValue('english_name', res.data.en)
        toast.success('Dịch tên tiếng Anh thành công!')
      }
    } catch (err) {
      console.error(err)
      toast.error('Có lỗi xảy ra khi dịch tên tiếng Anh.')
    } finally {
      setIsTranslatingName(false)
    }
  }

  // 2. Dịch Hướng nghiên cứu chính (Text) từ translations.vi.research_interests
  const handleTranslateResearchInterests = async () => {
    const interestsVi = form.getValues('translations.vi.research_interests')?.trim()
    if (!interestsVi) {
      toast.error('Vui lòng điền Hướng nghiên cứu Tiếng Việt trước khi dịch.')
      return
    }

    setIsTranslatingInterests(true)
    try {
      const res = await httpClient.post<Record<string, string>>('/translation', {
        text: interestsVi,
        target_languages: ['en'],
        context: 'research_direction'
      }, { timeout: 60000 })
      if (res.data?.en) {
        form.setValue('translations.en.research_interests', res.data.en)
        toast.success('Dịch hướng nghiên cứu thành công!')
      }
    } catch (err) {
      console.error(err)
      toast.error('Có lỗi xảy ra khi dịch hướng nghiên cứu.')
    } finally {
      setIsTranslatingInterests(false)
    }
  }

  // 3. Dịch Lý lịch khoa học (HTML) từ translations.vi.biography
  const handleTranslateBiography = async () => {
    const biographyVi = form.getValues('translations.vi.biography')?.trim()
    if (!biographyVi) {
      toast.error('Vui lòng điền Lý lịch khoa học Tiếng Việt trước khi dịch.')
      return
    }

    setIsTranslatingBiography(true)
    try {
      const res = await httpClient.post<Record<string, string>>('/translation/html', {
        html: biographyVi,
        target_languages: ['en'],
        context: 'scientific_profile'
      }, { timeout: 60000 })
      if (res.data?.en) {
        form.setValue('translations.en.biography', res.data.en)
        toast.success('Dịch lý lịch khoa học (HTML) thành công!')
      }
    } catch (err) {
      console.error(err)
      toast.error('Có lỗi xảy ra khi dịch lý lịch khoa học.')
    } finally {
      setIsTranslatingBiography(false)
    }
  }

  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmAction, setConfirmAction] = useState<(() => void) | null>(null)

  const onTranslateEnglishNameClick = () => {
    const enName = form.getValues('english_name')?.trim()
    if (enName) {
      setConfirmAction(() => handleTranslateEnglishName)
      setConfirmOpen(true)
    } else {
      handleTranslateEnglishName()
    }
  }

  const onTranslateResearchInterestsClick = () => {
    const enInterests = form.getValues('translations.en.research_interests')?.trim()
    if (enInterests) {
      setConfirmAction(() => handleTranslateResearchInterests)
      setConfirmOpen(true)
    } else {
      handleTranslateResearchInterests()
    }
  }

  const onTranslateBiographyClick = () => {
    const enBiography = form.getValues('translations.en.biography')?.trim()
    const cleanEnBiography = enBiography?.replace(/<[^>]*>/g, '').trim()
    if (cleanEnBiography) {
      setConfirmAction(() => handleTranslateBiography)
      setConfirmOpen(true)
    } else {
      handleTranslateBiography()
    }
  }

  // Mutation lưu dữ liệu
  const saveMutation = useMutation({
    mutationFn: async (values: TeacherFormValues) => {
      const payload = mapFormToPayload(values)
      if (isEditMode) {
        return teacherService.update(teacherId!, payload)
      } else {
        return teacherService.create(payload)
      }
    },
    onSuccess: (saved) => {
      toast.success(isEditMode ? 'Cập nhật hồ sơ giảng viên thành công!' : 'Thêm hồ sơ giảng viên mới thành công!')
      queryClient.invalidateQueries({ queryKey: ['teachers'] })
      queryClient.invalidateQueries({ queryKey: ['teachers-stats'] })
      backToList(saved?.department_id)
    },
    onError: (err: any) => {
      const errorData = err?.response?.data?.error || err?.response?.data
      toast.error(errorData?.message || 'Không thể lưu hồ sơ giảng viên. Vui lòng thử lại.')
    },
  })

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const fileError = validateImageFile(file, { maxSizeMb: 5 })
    if (fileError) {
      toast.error(fileError)
      e.target.value = ''
      return
    }

    setAvatarUploading(true)
    if (localAvatarUrlRef.current) URL.revokeObjectURL(localAvatarUrlRef.current)
    const localUrl = URL.createObjectURL(file)
    localAvatarUrlRef.current = localUrl
    setLocalAvatarUrl(localUrl)

    try {
      const res = await teacherService.uploadAvatar(file)
      form.setValue('avatar_object_key', res.object_key)
      form.clearErrors('avatar_object_key')
      toast.success('Tải ảnh đại diện lên thành công!')
    } catch (err: any) {
      toast.error(err?.response?.data?.error?.message || 'Không thể tải ảnh lên.')
      URL.revokeObjectURL(localUrl)
      if (localAvatarUrlRef.current === localUrl) localAvatarUrlRef.current = null
      setLocalAvatarUrl(null)
    } finally {
      setAvatarUploading(false)
      e.target.value = ''
    }
  }

  const handleRemoveAvatar = () => {
    form.setValue('avatar_object_key', '')
    if (localAvatarUrlRef.current) {
      URL.revokeObjectURL(localAvatarUrlRef.current)
      localAvatarUrlRef.current = null
    }
    setLocalAvatarUrl(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const onSubmit = (data: TeacherFormValues) => {
    saveMutation.mutate(data)
  }

  // Lỗi có thể nằm ở phần form đang khuất màn hình, nên phải báo rõ là chưa lưu và vì sao.
  const onInvalid = (errors: unknown) => {
    const firstMessage = (node: unknown): string | null => {
      if (!node || typeof node !== 'object') return null
      const message = (node as { message?: unknown }).message
      if (typeof message === 'string' && message) return message
      for (const child of Object.values(node)) {
        const found = firstMessage(child)
        if (found) return found
      }
      return null
    }
    toast.error(`Chưa lưu được hồ sơ: ${firstMessage(errors) || 'vui lòng kiểm tra lại các trường báo đỏ.'}`)
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto text-left">
      {/* Action Header */}
      <div className="flex items-center justify-between border-b pb-4">
        <div className="flex items-center gap-2">
          <Button
            onClick={() => backToList(initialValues.department_id)}
            variant="ghost"
            size="icon"
            className="h-9 w-9 rounded-full cursor-pointer hover:bg-muted"
          >
            <ArrowLeft className="h-4.5 w-4.5" />
          </Button>
          <div>
            <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
              <GraduationCap className="h-5.5 w-5.5 text-primary" />
              {isEditMode ? 'Chỉnh sửa hồ sơ giảng viên' : 'Thêm giảng viên mới'}
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              {isEditMode ? 'Cập nhật lý lịch khoa học và thông tin giảng viên' : 'Tạo mới hồ sơ khoa học của giảng viên mới'}
            </p>
          </div>
        </div>
        <Button data-guide="teacher-save"
          onClick={form.handleSubmit(onSubmit, onInvalid)}
          disabled={saveMutation.isPending}
          className="cursor-pointer text-xs h-9 font-semibold gap-1.5 shadow-sm"
        >
          {saveMutation.isPending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Save className="h-3.5 w-3.5" />
          )}
          <span>Lưu hồ sơ</span>
        </Button>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit, onInvalid)} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Left Column: Basic & i18n details (8/12) */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* Basic Information */}
            <Card data-guide="teacher-basic" className="border shadow-xs">
              <CardHeader className="pb-4">
                <CardTitle className="text-sm font-bold uppercase tracking-wider text-slate-800">Thông tin cơ bản</CardTitle>
                <CardDescription className="text-[11px]">Các thông tin cá nhân cơ bản của giảng viên.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Họ và tên */}
                  <FormField
                    control={form.control}
                    name="full_name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-semibold">Họ và tên <span className="text-destructive">*</span></FormLabel>
                        <FormControl>
                          <Input placeholder="Ví dụ: Nguyễn Văn A" className="text-xs focus-visible:ring-primary/20 h-9 bg-background" {...field} />
                        </FormControl>
                        <FormMessage className="text-[11px]" />
                      </FormItem>
                    )}
                  />

                  {/* Tên tiếng Anh */}
                  <FormField
                    control={form.control}
                    name="english_name"
                    render={({ field }) => (
                      <FormItem>
                        <div className="flex items-center justify-between">
                          <FormLabel className="text-xs font-semibold">Tên tiếng Anh (Không dấu)</FormLabel>
                          <Button
                            type="button"
                            variant="ghost"
                            className="h-6 text-[11px] text-primary hover:bg-primary/5 px-1.5 flex items-center gap-1 cursor-pointer"
                            onClick={onTranslateEnglishNameClick}
                            disabled={isTranslatingName}
                          >
                            {isTranslatingName ? <Loader2 className="h-3 w-3 animate-spin" /> : <Languages className="h-3.5 w-3.5" />}
                            <span>Dịch tự động</span>
                          </Button>
                        </div>
                        <FormControl>
                          <Input placeholder="Ví dụ: Nguyen Van A" className="text-xs focus-visible:ring-primary/20 h-9 bg-background" {...field} />
                        </FormControl>
                        <FormMessage className="text-[11px]" />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Bộ môn */}
                  <FormField
                    control={form.control}
                    name="department_id"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-semibold">Bộ môn <span className="text-destructive">*</span></FormLabel>
                        <Select onValueChange={field.onChange} value={field.value} disabled={lockDepartment}>
                          <FormControl>
                            <SelectTrigger className="text-xs h-9 bg-background focus:ring-primary/20">
                              <SelectValue placeholder="Chọn bộ môn sinh hoạt" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {departments.map((dept) => (
                              <SelectItem key={dept.id} value={dept.id} className="text-xs">
                                {dept.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage className="text-[11px]" />
                      </FormItem>
                    )}
                  />

                  {/* Chức vụ */}
                  <FormField
                    control={form.control}
                    name="position_id"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-semibold">Chức vụ chính <span className="text-destructive">*</span></FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger className="text-xs h-9 bg-background focus:ring-primary/20">
                              <SelectValue placeholder="Chọn chức vụ" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {positions.map((pos) => (
                              <SelectItem key={pos.id} value={pos.id} className="text-xs">
                                {pos.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage className="text-[11px]" />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Học hàm */}
                  <FormField
                    control={form.control}
                    name="academic_title_id"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-semibold">Học hàm</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value || ''}>
                          <FormControl>
                            <SelectTrigger className="text-xs h-9 bg-background focus:ring-primary/20">
                              <SelectValue placeholder="Chọn học hàm (nếu có)" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="" className="text-xs">Không có</SelectItem>
                            {academicTitles.map((title) => (
                              <SelectItem key={title.id} value={title.id} className="text-xs">
                                {title.name} ({title.abbreviation})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage className="text-[11px]" />
                      </FormItem>
                    )}
                  />

                  {/* Học vị */}
                  <FormField
                    control={form.control}
                    name="degree_id"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-semibold">Học vị</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value || ''}>
                          <FormControl>
                            <SelectTrigger className="text-xs h-9 bg-background focus:ring-primary/20">
                              <SelectValue placeholder="Chọn học vị (nếu có)" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="" className="text-xs">Không có</SelectItem>
                            {degrees.map((deg) => (
                              <SelectItem key={deg.id} value={deg.id} className="text-xs">
                                {deg.name} ({deg.abbreviation})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage className="text-[11px]" />
                      </FormItem>
                    )}
                  />
                </div>
              </CardContent>
            </Card>

            {/* i18n Fields Section */}
            <div data-guide="teacher-content" className="space-y-4 border border-border/80 p-4 rounded-2xl bg-muted/5 relative">
              <div className="flex items-center justify-between border-b pb-2">
                <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <Globe className="h-4 w-4 text-primary" />
                  <span>Nội dung Đa Ngôn Ngữ</span>
                </div>
              </div>

              {/* Language Tabs */}
              <div className="flex border bg-muted/20 rounded-lg p-1 gap-1">
                {[
                  { code: 'vi' as const, label: 'Tiếng Việt' },
                  { code: 'en' as const, label: 'Tiếng Anh' },
                ].map((tab) => (
                  <button
                    key={tab.code}
                    type="button"
                    onClick={() => setActiveTab(tab.code)}
                    className={cn(
                      "flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-xs font-semibold transition-all cursor-pointer",
                      activeTab === tab.code
                        ? "bg-card text-foreground shadow-xs border"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/30"
                    )}
                  >
                    <span>{tab.label}</span>
                  </button>
                ))}
              </div>

              {/* Localized inputs (sử dụng css hidden để tránh unmount làm mất data của CKEditor/Textarea khi chuyển tab) */}
              <div className="space-y-4 pt-2">
                {/* Tab Tiếng Việt */}
                <div className={cn("space-y-4", activeTab !== 'vi' && "hidden")}>
                  {/* Hướng nghiên cứu chính VI */}
                  <FormField
                    control={form.control}
                    name="translations.vi.research_interests"
                    render={({ field }) => (
                      <FormItem>
                        <div className="flex items-center justify-between">
                          <FormLabel className="text-xs font-semibold">Hướng nghiên cứu chính (VI)</FormLabel>
                          <Button
                            type="button"
                            variant="ghost"
                            className="h-6 text-[11px] text-primary hover:bg-primary/5 px-1.5 flex items-center gap-1 cursor-pointer"
                            onClick={onTranslateResearchInterestsClick}
                            disabled={isTranslatingInterests}
                          >
                            {isTranslatingInterests ? <Loader2 className="h-3 w-3 animate-spin" /> : <Languages className="h-3.5 w-3.5" />}
                            <span>Dịch sang EN</span>
                          </Button>
                        </div>
                        <FormControl>
                          <Textarea
                            placeholder="Ví dụ: Trí tuệ nhân tạo, Big Data..."
                            className="text-xs focus-visible:ring-primary/20 min-h-[70px] bg-background resize-none leading-relaxed"
                            {...field}
                            value={field.value || ''}
                          />
                        </FormControl>
                        <FormMessage className="text-[11px]" />
                      </FormItem>
                    )}
                  />

                  {/* Lý lịch khoa học VI */}
                  <div className="space-y-1.5 text-left">
                    <div className="flex items-center justify-between">
                      <FormLabel className="text-xs font-semibold">Lý lịch khoa học (VI)</FormLabel>
                      <Button
                        type="button"
                        variant="ghost"
                        className="h-6 text-[11px] text-primary hover:bg-primary/5 px-1.5 flex items-center gap-1 cursor-pointer"
                        onClick={onTranslateBiographyClick}
                        disabled={isTranslatingBiography}
                      >
                        {isTranslatingBiography ? <Loader2 className="h-3 w-3 animate-spin" /> : <Languages className="h-3.5 w-3.5" />}
                        <span>Dịch sang EN (HTML)</span>
                      </Button>
                    </div>
                    <FormField
                      control={form.control}
                      name="translations.vi.biography"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <CmsEditor
                              value={field.value || ''}
                              onChange={field.onChange}
                              placeholder="Soạn thảo lý lịch khoa học Tiếng Việt tại đây..."
                              minHeight={250}
                            />
                          </FormControl>
                          <FormMessage className="text-[11px]" />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                {/* Tab Tiếng Anh */}
                <div className={cn("space-y-4", activeTab !== 'en' && "hidden")}>
                  {/* Hướng nghiên cứu chính EN */}
                  <FormField
                    control={form.control}
                    name="translations.en.research_interests"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-semibold">Hướng nghiên cứu chính (EN)</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Example: Artificial Intelligence, Big Data..."
                            className="text-xs focus-visible:ring-primary/20 min-h-[70px] bg-background resize-none leading-relaxed"
                            {...field}
                            value={field.value || ''}
                          />
                        </FormControl>
                        <FormMessage className="text-[11px]" />
                      </FormItem>
                    )}
                  />

                  {/* Lý lịch khoa học EN */}
                  <div className="space-y-1.5 text-left">
                    <FormLabel className="text-xs font-semibold">Lý lịch khoa học (EN)</FormLabel>
                    <FormField
                      control={form.control}
                      name="translations.en.biography"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <CmsEditor
                              value={field.value || ''}
                              onChange={field.onChange}
                              placeholder="Draft academic biography in English here..."
                              minHeight={250}
                            />
                          </FormControl>
                          <FormMessage className="text-[11px]" />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              </div>
            </div>

          </div>

          {/* Right Column: Avatar, Contact Info & Settings (4/12) */}
          <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-4">
            
            {/* Avatar Upload Card */}
            <FormField
              control={form.control}
              name="avatar_object_key"
              render={({ fieldState }) => (
                <Card data-guide="teacher-avatar" className={cn("border shadow-xs text-center", fieldState.invalid && "border-destructive/50")}>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-bold uppercase tracking-wider text-slate-800 flex items-center justify-center gap-1">
                      <span>Ảnh đại diện</span>
                      <span className="text-destructive">*</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="flex flex-col items-center justify-center p-4 space-y-4">
                    <div className="relative h-32 w-32 rounded-full overflow-hidden border bg-muted flex items-center justify-center group shadow-sm">
                      {avatarPreview ? (
                        <img
                          src={avatarPreview}
                          alt="Avatar Preview"
                          className="size-full object-cover transition-transform group-hover:scale-105 duration-200"
                        />
                      ) : (
                        <div className="flex flex-col items-center text-muted-foreground/55 p-4">
                          <Camera className="h-9 w-9 mb-1.5 opacity-50" />
                          <span className="text-[11px] font-semibold">Chưa có ảnh</span>
                        </div>
                      )}

                      {!avatarUploading && (
                        <div className="absolute inset-0 bg-black/45 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            className="h-7 text-[11px] font-semibold cursor-pointer px-2 rounded-md"
                            onClick={() => fileInputRef.current?.click()}
                          >
                            Chọn ảnh
                          </Button>
                          {avatarKey && (
                            <Button
                              type="button"
                              size="icon"
                              variant="destructive"
                              className="h-7 w-7 p-0 cursor-pointer rounded-md"
                              onClick={handleRemoveAvatar}
                            >
                              <Trash className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      )}

                      {avatarUploading && (
                        <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                          <Loader2 className="h-6 w-6 animate-spin text-white" />
                        </div>
                      )}
                    </div>

                    <input
                      type="file"
                      accept="image/*"
                      ref={fileInputRef}
                      onChange={handleAvatarUpload}
                      className="hidden"
                    />
                    
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                      Hỗ trợ định dạng JPG, PNG. Ảnh đại diện sẽ tự động được lưu và tối ưu hóa trên máy chủ.
                    </p>
                    <FormMessage className="text-[11px]" />
                  </CardContent>
                </Card>
              )}
            />

            {/* Contact Details Card */}
            <Card data-guide="teacher-contact" className="border shadow-xs">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-bold uppercase tracking-wider text-slate-800">Thông tin liên hệ</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3.5">
                {/* Email */}
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-semibold">Email làm việc</FormLabel>
                      <FormControl>
                        <Input placeholder="username@university.edu.vn" className="text-xs focus-visible:ring-primary/20 h-9 bg-background" {...field} value={field.value || ''} />
                      </FormControl>
                      <FormMessage className="text-[11px]" />
                    </FormItem>
                  )}
                />

                {/* Điện thoại */}
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-semibold">Điện thoại di động</FormLabel>
                      <FormControl>
                        <Input placeholder="Ví dụ: 0987654321..." className="text-xs focus-visible:ring-primary/20 h-9 bg-background font-mono" {...field} value={field.value || ''} />
                      </FormControl>
                      <FormMessage className="text-[11px]" />
                    </FormItem>
                  )}
                />

                {/* Văn phòng */}
                <FormField
                  control={form.control}
                  name="office"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-semibold">Địa chỉ văn phòng</FormLabel>
                      <FormControl>
                        <Input placeholder="Ví dụ: Phòng 301, Nhà A1" className="text-xs focus-visible:ring-primary/20 h-9 bg-background" {...field} value={field.value || ''} />
                      </FormControl>
                      <FormMessage className="text-[11px]" />
                    </FormItem>
                  )}
                />

                {/* Website cá nhân */}
                <FormField
                  control={form.control}
                  name="website"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-semibold">Website cá nhân / Google Scholar</FormLabel>
                      <FormControl>
                        <Input placeholder="https://scholar.google.com/..." className="text-xs focus-visible:ring-primary/20 h-9 bg-background" {...field} value={field.value || ''} />
                      </FormControl>
                      <FormMessage className="text-[11px]" />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Settings Card */}
            <Card className="border shadow-xs">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-bold uppercase tracking-wider text-slate-800">Cấu hình & Sắp xếp</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Thứ tự sắp xếp */}
                <FormField
                  control={form.control}
                  name="sort_order"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-semibold">Vị trí hiển thị</FormLabel>
                      <FormControl>
                        <Input type="number" min={1} step={1} placeholder="1" className="text-xs focus-visible:ring-primary/20 h-9 bg-background" {...field} />
                      </FormControl>
                      <FormDescription className="text-[11px] leading-relaxed text-muted-foreground/80">
                        Vị trí trong đơn vị, 1 là đứng đầu. Những người phía sau tự động lùi xuống.
                      </FormDescription>
                      <FormMessage className="text-[11px]" />
                    </FormItem>
                  )}
                />

                {/* Trạng thái hoạt động */}
                <FormField
                  control={form.control}
                  name="is_active"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3.5 bg-muted/10">
                      <div className="space-y-0.5">
                        <FormLabel className="text-xs font-semibold">Trạng thái hoạt động</FormLabel>
                        <FormDescription className="text-[11px] leading-relaxed text-muted-foreground/80">
                          Cho phép giảng viên hoạt động và hiển thị trên cổng thông tin.
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          className="scale-75 cursor-pointer"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

          </div>

        </form>
      </Form>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Xác nhận ghi đè bản dịch"
        description="Thông tin Tiếng Anh hiện tại đã có dữ liệu. Bạn có chắc chắn muốn dịch lại và ghi đè bản dịch cũ không?"
        onConfirm={() => {
          confirmAction?.()
          setConfirmOpen(false)
        }}
      />
    </div>
  )
}
