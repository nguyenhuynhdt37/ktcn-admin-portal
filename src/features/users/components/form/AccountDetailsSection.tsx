import { useState } from 'react'
import { Building2, Eye, EyeOff, Loader2, Shield } from 'lucide-react'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/shared/components/ui/card'
import { cn } from '@/lib/utils'
import type { UserRoleCode } from '../../types/users.types'

export interface DepartmentOption {
  id: string
  name: string
  unit_type?: string
}

interface AccountDetailsSectionProps {
  isEditMode: boolean
  username: string
  setUsername: (username: string) => void
  email: string
  setEmail: (email: string) => void
  fullName: string
  setFullName: (name: string) => void
  phone: string
  setPhone: (phone: string) => void
  role: UserRoleCode
  setRole: (role: UserRoleCode) => void
  departmentId: string
  setDepartmentId: (id: string) => void
  departments: DepartmentOption[]
  canEditRole?: boolean
  allowSuperAdminRole?: boolean
  password?: string
  setPassword?: (password: string) => void
  confirmPassword?: string
  setConfirmPassword?: (password: string) => void
  emailError: string | null
  isCheckingEmail: boolean
  usernameError?: string | null
  isCheckingUsername?: boolean
  disabled?: boolean
}

export function AccountDetailsSection({
  isEditMode,
  username,
  setUsername,
  email,
  setEmail,
  fullName,
  setFullName,
  phone,
  setPhone,
  role,
  setRole,
  departmentId,
  setDepartmentId,
  departments,
  canEditRole = true,
  allowSuperAdminRole = false,
  password = '',
  setPassword,
  confirmPassword = '',
  setConfirmPassword,
  emailError,
  isCheckingEmail,
  usernameError = null,
  isCheckingUsername = false,
  disabled = false,
}: AccountDetailsSectionProps) {
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const showDepartmentField = role === 'faculty_admin' || role === 'collaborator'
  const isDepartmentRequired = role === 'faculty_admin'

  // Prioritize faculties at top of list while still allowing child units if needed
  const sortedDepartments = [...departments].sort((a, b) => {
    const aIsFaculty = a.unit_type === 'faculty' ? 0 : 1
    const bIsFaculty = b.unit_type === 'faculty' ? 0 : 1
    if (aIsFaculty !== bIsFaculty) return aIsFaculty - bIsFaculty
    return a.name.localeCompare(b.name, 'vi')
  })

  return (
    <Card data-guide="user-account">
      <CardHeader>
        <CardTitle className="text-base">Thông tin tài khoản & Phân quyền</CardTitle>
        <CardDescription>Xác thực đăng nhập, vai trò hệ thống và đơn vị quản lý.</CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Username */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-muted-foreground">Tên đăng nhập *</Label>
            <div className="relative">
              <Input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={isEditMode || disabled}
                placeholder="Ví dụ: cet.fit"
                className={cn(
                  'pr-9',
                  usernameError && 'border-destructive focus-visible:ring-destructive'
                )}
                required
              />
              {isCheckingUsername && (
                <Loader2 className="absolute right-2.5 top-2.5 h-4 w-4 animate-spin text-muted-foreground" />
              )}
            </div>
            {usernameError && (
              <p className="text-[11px] text-destructive font-medium mt-1">{usernameError}</p>
            )}
          </div>

          {/* Email */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-muted-foreground">Địa chỉ Email *</Label>
            <div className="relative">
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isEditMode || disabled}
                placeholder="cntt@vinhuni.edu.vn"
                className={cn(
                  'pr-9',
                  emailError && 'border-destructive focus-visible:ring-destructive'
                )}
                required
              />
              {isCheckingEmail && (
                <Loader2 className="absolute right-2.5 top-2.5 h-4 w-4 animate-spin text-muted-foreground" />
              )}
            </div>
            {emailError && (
              <p className="text-[11px] text-destructive font-medium mt-1">{emailError}</p>
            )}
          </div>

          {/* Password Fields */}
          {setPassword && setConfirmPassword && (
            <>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-muted-foreground">
                  {isEditMode
                    ? 'Cấp lại mật khẩu (để trống nếu không đổi)'
                    : 'Mật khẩu tài khoản *'}
                </Label>
                <div className="relative">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword?.(e.target.value)}
                    disabled={disabled}
                    placeholder={isEditMode ? 'Mật khẩu mới cấp lại...' : 'Mật khẩu bảo mật...'}
                    className="pr-9"
                    required={!isEditMode}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-muted-foreground">
                  {isEditMode ? 'Xác nhận mật khẩu cấp lại' : 'Xác nhận mật khẩu *'}
                </Label>
                <div className="relative">
                  <Input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword?.(e.target.value)}
                    disabled={disabled}
                    placeholder={isEditMode ? 'Nhập lại mật khẩu mới...' : 'Nhập lại mật khẩu...'}
                    className="pr-9"
                    required={!isEditMode}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    aria-label={showConfirmPassword ? 'Ẩn mật khẩu xác nhận' : 'Hiện mật khẩu xác nhận'}
                    className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            </>
          )}

          {/* Full Name */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-muted-foreground">Họ và Tên *</Label>
            <Input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              disabled={disabled}
              placeholder="Ví dụ: Nguyễn Minh Hoàng"
              required
            />
          </div>

          {/* Phone */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-muted-foreground">Số điện thoại</Label>
            <Input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              disabled={disabled}
              placeholder="Ví dụ: 0912345678"
            />
          </div>

          {/* Role */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5 text-primary" />
              Vai trò tài khoản *
            </Label>
            <Select
              value={role}
              onValueChange={(val) => {
                const next = val as UserRoleCode
                setRole(next)
                if (next === 'admin' || next === 'super_admin') {
                  setDepartmentId('')
                }
              }}
              disabled={disabled || !canEditRole}
            >
              <SelectTrigger className="cursor-pointer">
                <SelectValue placeholder="Chọn vai trò..." />
              </SelectTrigger>
              <SelectContent>
                {(allowSuperAdminRole || role === 'super_admin') && (
                  <SelectItem value="super_admin">Super Admin (Quản trị tối cao)</SelectItem>
                )}
                <SelectItem value="admin">Quản trị viên (Cấp Trường)</SelectItem>
                <SelectItem value="faculty_admin">Tài khoản Khoa (Quản lý Khoa)</SelectItem>
                <SelectItem value="collaborator">Cộng tác viên (Đăng bài viết)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Faculty / Department */}
          {showDepartmentField && (
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 text-primary" />
                Khoa / Đơn vị trực thuộc {isDepartmentRequired ? '*' : '(Tùy chọn)'}
              </Label>
              <Select
                value={departmentId || '__none__'}
                onValueChange={(val) => setDepartmentId(val === '__none__' ? '' : val)}
                disabled={disabled || !canEditRole}
              >
                <SelectTrigger className="cursor-pointer">
                  <SelectValue
                    placeholder={
                      isDepartmentRequired ? 'Chọn Khoa quản lý...' : 'Không gắn đơn vị cụ thể'
                    }
                  />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  {!isDepartmentRequired && (
                    <SelectItem value="__none__">Không gắn đơn vị cụ thể</SelectItem>
                  )}
                  {sortedDepartments.map((dept) => (
                    <SelectItem key={dept.id} value={dept.id}>
                      {dept.unit_type === 'faculty' ? dept.name : `↳ ${dept.name}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {isDepartmentRequired && (
                <p className="text-[11px] text-muted-foreground">
                  Đơn vị này xác định phạm vi quản lý của tài khoản Khoa. Quyền chương trình đào tạo và danh mục bài viết được cấu hình riêng.
                </p>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
