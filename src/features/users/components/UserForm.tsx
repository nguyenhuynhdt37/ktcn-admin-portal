import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Loader2, ArrowLeft } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import {
  FACULTY_PERMISSIONS,
  getUserRole,
  isAdminUser,
  isSuperAdmin,
  useAuthStore,
  type FacultyPermission,
} from '@/stores/authStore'
import { departmentService } from '@/features/departments/services/departmentService'
import { usersService } from '../services/usersService'
import type { UserRoleCode } from '../types/users.types'
import { AvatarSection } from './form/AvatarSection'
import { AccountDetailsSection } from './form/AccountDetailsSection'
import { BioSection } from './form/BioSection'
import { StatusSection } from './form/StatusSection'
import { FacultyPermissionsSection } from './form/FacultyPermissionsSection'
import { getMediaUrl } from '@/features/articles/utils/media'
import { MIN_PASSWORD_LENGTH } from '@/shared/utils/security'

const USERNAME_PATTERN = /^[a-zA-Z0-9_.-]{3,30}$/

interface UserFormProps {
  userId?: string | null
}

function resolveDetailRole(detail: {
  role?: string
  username?: string
  is_admin?: boolean
  roles?: ({ code?: string } | string)[]
} | null | undefined): UserRoleCode {
  if (!detail) return 'collaborator'
  if (
    detail.role === 'super_admin' ||
    detail.role === 'admin' ||
    detail.role === 'faculty_admin' ||
    detail.role === 'collaborator'
  ) {
    return detail.role
  }
  const roleCodes = (detail.roles || []).map((r) => (typeof r === 'string' ? r : r.code || ''))
  if (detail.username === 'superadmin' || roleCodes.includes('super_admin')) return 'super_admin'
  if (detail.is_admin || roleCodes.includes('admin')) return 'admin'
  if (roleCodes.includes('faculty_admin')) return 'faculty_admin'
  return 'collaborator'
}

export function UserForm({ userId }: UserFormProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { user: currentUser } = useAuthStore()

  const isEditMode = !!userId
  const isAdmin = isAdminUser(currentUser)
  const isCallerSuper = isSuperAdmin(currentUser)
  const isAuthorized = isAdmin || (isEditMode && userId === currentUser?.id)
  const canSave = isAuthorized

  const { data: userDetail, isLoading: isLoadingDetail } = useQuery({
    queryKey: ['users', userId],
    queryFn: () => usersService.getDetail(userId!),
    enabled: isEditMode,
  })

  const { data: departmentPage } = useQuery({
    queryKey: ['departments-for-user-form'],
    queryFn: () => departmentService.list({ page: 1, page_size: 200, is_active: true }),
    enabled: isAuthorized,
  })

  const [usernameState, setUsernameState] = useState<string | null>(null)
  const [emailState, setEmailState] = useState<string | null>(null)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [fullNameState, setFullName] = useState<string | null>(null)
  const [phoneState, setPhone] = useState<string | null>(null)
  const [bioState, setBio] = useState<string | null>(null)
  const [roleState, setRoleState] = useState<UserRoleCode | null>(null)
  const [departmentIdState, setDepartmentIdState] = useState<string | null>(null)
  const [manageProgramsState, setManagePrograms] = useState<boolean>()
  const [articleCategoryState, setArticleCategories] = useState<string[] | null>()
  const [facultyPermissionState, setFacultyPermissions] = useState<FacultyPermission[]>()
  const [avatarIdState, setAvatarId] = useState<string | null | undefined>(undefined)
  const [avatarUrlState, setAvatarUrl] = useState<string | null | undefined>(undefined)
  const [isActiveState, setIsActive] = useState<boolean | null>(null)
  const [isUploading, setIsUploading] = useState(false)

  const username = usernameState ?? (isEditMode && userDetail ? userDetail.username : '')
  const email = emailState ?? (isEditMode && userDetail ? userDetail.email : '')
  const fullName = fullNameState ?? (isEditMode && userDetail ? userDetail.full_name : '')
  const phone = phoneState ?? (isEditMode && userDetail ? userDetail.phone || '' : '')
  const bio = bioState ?? (isEditMode && userDetail ? userDetail.bio || '' : '')
  const role: UserRoleCode =
    roleState ?? (isEditMode && userDetail ? resolveDetailRole(userDetail) : 'collaborator')
  const departmentId =
    departmentIdState ?? (isEditMode && userDetail ? userDetail.department_id || '' : '')
  const avatarId =
    avatarIdState !== undefined
      ? avatarIdState
      : isEditMode && userDetail
        ? userDetail.avatar_id
        : null
  const avatarUrl =
    avatarUrlState !== undefined
      ? avatarUrlState
      : isEditMode && userDetail?.avatar_url
        ? getMediaUrl(userDetail.avatar_url)
        : null
  const isActive = isActiveState ?? (isEditMode && userDetail ? userDetail.is_active : true)

  const targetIsSuperAdmin =
    isEditMode && userDetail ? resolveDetailRole(userDetail) === 'super_admin' : false
  const wasFaculty = resolveDetailRole(userDetail) === 'faculty_admin'
  const canManagePrograms =
    manageProgramsState ?? (wasFaculty && userDetail?.can_manage_programs !== false)
  const initialArticleCategories = wasFaculty ? userDetail?.article_category_ids ?? null : []
  const articleCategoryIds =
    articleCategoryState === undefined ? initialArticleCategories : articleCategoryState
  const facultyPermissions = facultyPermissionState ??
    (wasFaculty ? userDetail?.faculty_permissions ?? FACULTY_PERMISSIONS : [])
  const canEditRole =
    isAdmin &&
    (!targetIsSuperAdmin || isCallerSuper) &&
    !(isEditMode && userDetail?.username === 'superadmin')

  const [emailError, setEmailError] = useState<string | null>(null)
  const [isCheckingEmail, setIsCheckingEmail] = useState(false)
  const [usernameError, setUsernameError] = useState<string | null>(null)
  const [isCheckingUsername, setIsCheckingUsername] = useState(false)

  const setUsername = (val: string) => {
    setUsernameState(val)
    if (!USERNAME_PATTERN.test(val)) {
      setUsernameError(null)
    }
  }

  const setEmail = (val: string) => {
    setEmailState(val)
    if (!val.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
      setEmailError(null)
    }
  }

  useEffect(() => {
    if (isEditMode || !username.trim()) return
    if (!USERNAME_PATTERN.test(username)) return
    const timer = setTimeout(async () => {
      setIsCheckingUsername(true)
      try {
        const res = await usersService.checkUsername(username)
        setUsernameError(res.exists ? 'Tên đăng nhập này đã được sử dụng' : null)
      } catch (err) {
        console.error('Failed to validate username duplicate', err)
      } finally {
        setIsCheckingUsername(false)
      }
    }, 500)
    return () => clearTimeout(timer)
  }, [username, isEditMode])

  useEffect(() => {
    if (isEditMode || !email.trim()) return
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return
    const timer = setTimeout(async () => {
      setIsCheckingEmail(true)
      try {
        const res = await usersService.checkEmail(email)
        setEmailError(res.exists ? 'Địa chỉ email này đã được sử dụng bởi thành viên khác' : null)
      } catch (err) {
        console.error('Failed to validate email duplicate', err)
      } finally {
        setIsCheckingEmail(false)
      }
    }, 500)
    return () => clearTimeout(timer)
  }, [email, isEditMode])

  const saveMutation = useMutation({
    mutationFn: async () => {
      const normalizedDepartmentId =
        role === 'faculty_admin' || role === 'collaborator' ? departmentId || null : null

      const permissionsPayload = canEditRole && role === 'faculty_admin'
        ? {
            can_manage_programs: !wasFaculty || manageProgramsState !== undefined
              ? canManagePrograms
              : undefined,
            article_category_ids: !wasFaculty || articleCategoryState !== undefined
              ? articleCategoryIds
              : undefined,
            faculty_permissions: !wasFaculty || facultyPermissionState !== undefined
              ? [...facultyPermissions]
              : undefined,
          }
        : {}
      const basePayload = {
        full_name: fullName.trim(),
        phone: phone.trim() || null,
        bio: bio || null,
        avatar_id: avatarId,
        is_active: isActive,
        ...(isAdmin ? { role, department_id: normalizedDepartmentId } : {}),
        ...permissionsPayload,
      }

      if (isEditMode) {
        return usersService.update(userId!, {
          ...basePayload,
          ...(password ? { password } : {}),
        })
      }
      return usersService.create({
        ...basePayload,
        role,
        department_id: normalizedDepartmentId,
        username: username.trim(),
        email: email.trim(),
        password,
      })
    },
    onSuccess: () => {
      toast.success(
        isEditMode ? 'Cập nhật thành viên thành công!' : 'Thêm thành viên mới thành công!'
      )
      queryClient.invalidateQueries({ queryKey: ['users'] })
      navigate(isAdmin ? '/users' : '/profile')
    },
    onError: (err: unknown) => {
      const errorObj = err as {
        response?: { data?: { error?: { code?: string; message?: string }; detail?: { msg?: string }[] } }
      }
      const errorData = errorObj?.response?.data?.error
      const code = errorData?.code
      const validationMsg = errorObj?.response?.data?.detail?.[0]?.msg

      if (code === 'USERNAME_DUPLICATE') {
        toast.error('Tên đăng nhập đã tồn tại trên hệ thống.')
      } else if (code === 'EMAIL_DUPLICATE') {
        toast.error('Địa chỉ email đã được sử dụng bởi người dùng khác.')
      } else if (code === 'AVATAR_NOT_FOUND') {
        toast.error('Lỗi: Ảnh đại diện không tồn tại trong hệ thống media.')
      } else {
        toast.error(errorData?.message || validationMsg || 'Không thể lưu thông tin thành viên')
      }
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!canSave) {
      toast.error('Bạn không có quyền thực hiện thao tác này.')
      return
    }

    if (fullName.trim().length < 2 || fullName.trim().length > 50) {
      toast.error('Họ và tên phải từ 2 đến 50 ký tự')
      return
    }

    if (role === 'faculty_admin' && !departmentId) {
      toast.error('Tài khoản Khoa bắt buộc phải chọn Khoa/Đơn vị trực thuộc')
      return
    }

    if (!isEditMode) {
      if (!USERNAME_PATTERN.test(username)) {
        toast.error(
          'Tên đăng nhập phải từ 3–30 ký tự, chỉ gồm chữ cái, chữ số, dấu chấm (.), gạch dưới (_) và gạch ngang (-)'
        )
        return
      }
      if (usernameError) {
        toast.error('Tên đăng nhập đã được sử dụng, vui lòng chọn tên khác')
        return
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        toast.error('Địa chỉ email không đúng định dạng')
        return
      }
      if (emailError) {
        toast.error('Email đã được sử dụng, vui lòng chọn email khác')
        return
      }
      if (!password || password.length < MIN_PASSWORD_LENGTH) {
        toast.error(`Mật khẩu phải chứa ít nhất ${MIN_PASSWORD_LENGTH} ký tự`)
        return
      }
      if (password !== confirmPassword) {
        toast.error('Mật khẩu xác nhận không trùng khớp')
        return
      }
    }

    if (isEditMode && password) {
      if (password.length < MIN_PASSWORD_LENGTH) {
        toast.error(`Mật khẩu cấp lại phải chứa ít nhất ${MIN_PASSWORD_LENGTH} ký tự`)
        return
      }
      if (password !== confirmPassword) {
        toast.error('Mật khẩu xác nhận cấp lại không trùng khớp')
        return
      }
    }

    if (phone && !/^[0-9+]{9,15}$/.test(phone)) {
      toast.error('Số điện thoại không hợp lệ (phải từ 9-15 số)')
      return
    }

    saveMutation.mutate()
  }

  if (isEditMode && isLoadingDetail) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground animate-pulse">
            Đang tải thông tin thành viên...
          </p>
        </div>
      </div>
    )
  }

  if (!isAuthorized) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center space-y-2">
        <h3 className="text-xl font-semibold text-destructive">Truy cập bị từ chối</h3>
        <p className="text-muted-foreground">
          Bạn không có quyền quản trị hoặc chỉnh sửa tài khoản này (vai trò hiện tại: {getUserRole(currentUser)}).
        </p>
      </div>
    )
  }

  const departments = (departmentPage?.items || []).map((d) => ({
    id: d.id,
    name: d.name,
    unit_type: d.unit_type,
  }))
  if (
    isEditMode &&
    userDetail?.department_id &&
    !departments.some((d) => d.id === userDetail.department_id)
  ) {
    departments.push({
      id: userDetail.department_id,
      name: userDetail.department_name || 'Đơn vị trực thuộc',
      unit_type: 'faculty',
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/users')}
            className="gap-1.5 -ml-2 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Quay lại
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            {isEditMode ? 'Cập nhật thành viên' : 'Thêm thành viên mới'}
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            {isEditMode
              ? 'Chỉnh sửa thông tin tài khoản và phân quyền đơn vị'
              : 'Tạo tài khoản Quản trị viên, Tài khoản Khoa hoặc Cộng tác viên'}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <AccountDetailsSection
            isEditMode={isEditMode}
            username={username}
            setUsername={setUsername}
            email={email}
            setEmail={setEmail}
            fullName={fullName}
            setFullName={setFullName}
            phone={phone}
            setPhone={setPhone}
            role={role}
            setRole={setRoleState}
            departmentId={departmentId}
            setDepartmentId={setDepartmentIdState}
            departments={departments}
            canEditRole={canEditRole}
            allowSuperAdminRole={isCallerSuper}
            password={password}
            setPassword={setPassword}
            confirmPassword={confirmPassword}
            setConfirmPassword={setConfirmPassword}
            emailError={emailError}
            isCheckingEmail={isCheckingEmail}
            usernameError={usernameError}
            isCheckingUsername={isCheckingUsername}
            disabled={!canSave}
          />

          {canEditRole && role === 'faculty_admin' && (
            <FacultyPermissionsSection
              canManagePrograms={canManagePrograms}
              setCanManagePrograms={setManagePrograms}
              categoryIds={articleCategoryIds}
              setCategoryIds={setArticleCategories}
              permissions={facultyPermissions}
              setPermissions={setFacultyPermissions}
            />
          )}

          <BioSection
            key={userId || 'new'}
            bio={bio}
            setBio={setBio}
            disabled={!canSave}
          />
        </div>

        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-4 space-y-6">
            <AvatarSection
              avatarUrl={avatarUrl}
              isUploading={isUploading}
              setIsUploading={setIsUploading}
              setAvatarId={setAvatarId}
              setAvatarUrl={setAvatarUrl}
              disabled={!canSave}
            />

            <StatusSection
              isActive={isActive}
              setIsActive={setIsActive}
              disabled={!canSave || !isAdmin}
            />
          </div>
        </div>

        <div data-guide="user-save" className="lg:col-span-12 flex justify-end gap-3 pt-4 border-t">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate('/users')}
            className="cursor-pointer"
          >
            Hủy bỏ
          </Button>
          {canSave && (
            <Button
              type="submit"
              disabled={saveMutation.isPending}
              className="cursor-pointer"
            >
              {saveMutation.isPending ? 'Đang lưu...' : 'Xác nhận lưu'}
            </Button>
          )}
        </div>
      </form>
    </div>
  )
}
