import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import dayjs from 'dayjs'
import {
  MoreHorizontal,
  Plus,
  ArrowUpDown,
  User,
  Building2,
} from 'lucide-react'
import type { ColumnDef } from '@tanstack/react-table'

import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu'
import { Badge } from '@/shared/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select'
import { DataTable } from '@/shared/components/DataTable'
import { ConfirmDialog } from '@/shared/components/ConfirmDialog'

import {
  ROLE_LABELS,
  isAdminUser,
  isSuperAdmin,
  useAuthStore,
  type UserRole,
} from '@/stores/authStore'
import { usersService } from '../services/usersService'
import { getMediaUrl } from '@/features/articles/utils/media'
import type { UserData } from '../types/users.types'

function resolveRowRole(user: UserData): UserRole {
  if (
    user.role === 'super_admin' ||
    user.role === 'admin' ||
    user.role === 'faculty_admin' ||
    user.role === 'collaborator'
  ) {
    return user.role
  }
  const roleCodes = (user.roles || []).map((r) => (typeof r === 'string' ? r : r.code))
  if (user.username === 'superadmin' || roleCodes.includes('super_admin')) return 'super_admin'
  if (user.is_admin || roleCodes.includes('admin')) return 'admin'
  if (roleCodes.includes('faculty_admin')) return 'faculty_admin'
  return 'collaborator'
}

function getRoleBadgeClass(role: UserRole): string {
  switch (role) {
    case 'super_admin':
      return 'bg-purple-500/15 text-purple-700 border-purple-500/30 dark:text-purple-300'
    case 'admin':
      return 'bg-primary/10 text-primary border-primary/25'
    case 'faculty_admin':
      return 'bg-sky-500/15 text-sky-700 border-sky-500/30 dark:text-sky-300'
    default:
      return 'bg-muted text-muted-foreground border-border'
  }
}

export function UsersPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { user: currentUser } = useAuthStore()
  const [searchParams, setSearchParams] = useSearchParams()
  const [confirmUserAction, setConfirmUserAction] = useState<{
    type: 'delete' | 'restore'
    id: string
    fullName: string
  } | null>(null)

  const isAdmin = isAdminUser(currentUser)
  const isCallerSuperAdmin = isSuperAdmin(currentUser)

  const canView = isAdmin
  const canCreate = isAdmin
  const canUpdate = isAdmin
  const canDelete = isAdmin

  const parsedPage = Number.parseInt(searchParams.get('page') || '1', 10)
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage - 1 : 0
  const pageSize = 10
  const roleFilter = searchParams.get('role') || searchParams.get('role_code') || 'all'
  const isDeletedFilter = searchParams.get('is_deleted') === 'true'
  const statusFilter = isDeletedFilter
    ? 'deleted'
    : searchParams.get('is_active') === 'true'
      ? 'active'
      : searchParams.get('is_active') === 'false'
        ? 'inactive'
        : 'all'

  const urlSearch = searchParams.get('search') || ''
  const [search, setSearch] = useState(urlSearch)
  const [debouncedSearch, setDebouncedSearch] = useState(search)

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search)
    }, 400)
    return () => clearTimeout(timer)
  }, [search])

  useEffect(() => {
    const trimmed = debouncedSearch.trim()
    if (trimmed === urlSearch) return
    const params = new URLSearchParams(searchParams)
    if (trimmed) {
      params.set('search', trimmed)
    } else {
      params.delete('search')
    }
    params.set('page', '1')
    setSearchParams(params)
  }, [debouncedSearch, urlSearch, searchParams, setSearchParams])

  const handleRoleFilterChange = (val: string) => {
    const params = new URLSearchParams(searchParams)
    params.delete('role_code')
    if (val !== 'all') {
      params.set('role', val)
    } else {
      params.delete('role')
    }
    params.set('page', '1')
    setSearchParams(params)
  }

  const handleStatusFilterChange = (val: string) => {
    const params = new URLSearchParams(searchParams)
    if (val === 'active') {
      params.set('is_active', 'true')
      params.delete('is_deleted')
    } else if (val === 'inactive') {
      params.set('is_active', 'false')
      params.delete('is_deleted')
    } else if (val === 'deleted') {
      params.set('is_deleted', 'true')
      params.delete('is_active')
    } else {
      params.delete('is_active')
      params.delete('is_deleted')
    }
    params.set('page', '1')
    setSearchParams(params)
  }

  const handlePageChange = (newPage: number) => {
    const params = new URLSearchParams(searchParams)
    params.set('page', String(newPage + 1))
    setSearchParams(params)
  }

  const { data, isLoading } = useQuery({
    queryKey: ['users', debouncedSearch, roleFilter, statusFilter, page, isDeletedFilter],
    queryFn: async () => {
      const params: Record<string, string> = {
        page: String(page + 1),
        page_size: String(pageSize),
      }
      if (debouncedSearch) params.search = debouncedSearch
      if (roleFilter !== 'all') params.role = roleFilter
      if (isDeletedFilter) {
        params.is_deleted = 'true'
      } else if (statusFilter !== 'all') {
        params.is_active = statusFilter === 'active' ? 'true' : 'false'
      }

      return usersService.list(params)
    },
    enabled: canView,
  })

  const deleteMutation = useMutation({
    mutationFn: usersService.delete,
    onSuccess: () => {
      toast.success(
        'Tài khoản đã được xóa mềm. Bạn có thể chuyển sang bộ lọc "Đã xóa" để khôi phục.'
      )
      queryClient.invalidateQueries({ queryKey: ['users'] })
    },
    onError: (err: unknown) => {
      const errorObj = err as { response?: { data?: { error?: { code?: string; message?: string } } } }
      const errorData = errorObj?.response?.data?.error
      const code = errorData?.code
      if (code === 'SELF_DELETION_DENIED') {
        toast.error(
          'Không thể thực hiện: Bạn không thể tự xóa chính tài khoản đang đăng nhập của mình.'
        )
      } else if (code === 'SUPERADMIN_DELETION_DENIED') {
        toast.error(
          'Lỗi bảo mật: Không thể xóa tài khoản của người quản trị tối cao (Super Admin).'
        )
      } else {
        toast.error(errorData?.message || 'Không thể xóa thành viên')
      }
    },
  })

  const restoreMutation = useMutation({
    mutationFn: usersService.restore,
    onSuccess: () => {
      toast.success('Khôi phục tài khoản thành công!')
      queryClient.invalidateQueries({ queryKey: ['users'] })
    },
    onError: (err: unknown) => {
      const errorObj = err as { response?: { data?: { error?: { message?: string } } } }
      const errorData = errorObj?.response?.data?.error
      toast.error(errorData?.message || 'Không thể khôi phục tài khoản')
    },
  })

  if (!canView) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center space-y-2">
        <h3 className="text-xl font-semibold text-destructive">Truy cập bị từ chối</h3>
        <p className="text-muted-foreground">
          Bạn không có quyền truy cập chức năng Quản lý thành viên.
        </p>
      </div>
    )
  }

  const columns: ColumnDef<UserData>[] = [
    {
      accessorKey: 'username',
      header: 'Tên đăng nhập',
      cell: ({ row }) => <span className="font-medium">{row.getValue('username')}</span>,
    },
    {
      accessorKey: 'full_name',
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          className="-ml-4 cursor-pointer"
        >
          Họ tên
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => {
        const user = row.original
        return (
          <div className="flex items-center gap-2.5">
            <div className="relative flex h-8 w-8 shrink-0 overflow-hidden rounded-full border bg-muted items-center justify-center">
              {user.avatar_url ? (
                <img
                  src={getMediaUrl(user.avatar_url)}
                  alt={user.full_name}
                  className="aspect-square h-full w-full object-cover"
                />
              ) : (
                <User className="h-4 w-4 text-muted-foreground" />
              )}
            </div>
            <span className="font-medium text-foreground">{user.full_name}</span>
          </div>
        )
      },
    },
    {
      accessorKey: 'email',
      header: 'Email',
    },
    {
      id: 'role_and_department',
      header: 'Vai trò & Đơn vị',
      cell: ({ row }) => {
        const user = row.original
        const role = resolveRowRole(user)
        return (
          <div className="flex flex-col items-start gap-1">
            <Badge variant="outline" className={`text-xs font-medium ${getRoleBadgeClass(role)}`}>
              {ROLE_LABELS[role]}
            </Badge>
            {user.department_name && (
              <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground max-w-[220px] truncate">
                <Building2 className="h-3 w-3 shrink-0 text-primary/70" />
                <span className="truncate" title={user.department_name}>
                  {user.department_name}
                </span>
              </span>
            )}
          </div>
        )
      },
    },
    {
      accessorKey: 'is_active',
      header: 'Trạng thái',
      cell: ({ row }) => {
        const isActive = row.getValue('is_active') as boolean
        if (isDeletedFilter) {
          return (
            <Badge
              variant="outline"
              className="bg-red-50 text-red-700 border-red-200 dark:bg-red-950/20 dark:text-red-400 dark:border-red-900/30 font-medium"
            >
              Đã xóa
            </Badge>
          )
        }
        return (
          <Badge variant={isActive ? 'default' : 'destructive'}>
            {isActive ? 'Hoạt động' : 'Tạm khóa'}
          </Badge>
        )
      },
    },
    {
      accessorKey: 'created_at',
      header: 'Ngày tạo',
      cell: ({ row }) => dayjs(row.getValue('created_at')).format('DD/MM/YYYY'),
    },
    {
      id: 'actions',
      cell: ({ row }) => {
        const user = row.original
        const isTargetSuperAdmin = resolveRowRole(user) === 'super_admin'
        const canModify = !isTargetSuperAdmin || isCallerSuperAdmin

        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0 cursor-pointer">
                <span className="sr-only">Mở menu thao tác</span>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Hành động</DropdownMenuLabel>
              <DropdownMenuItem
                className="cursor-pointer"
                onClick={() => navigator.clipboard.writeText(user.id)}
              >
                Sao chép ID
              </DropdownMenuItem>
              {isDeletedFilter ? canModify && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="cursor-pointer text-emerald-600 focus:text-emerald-700 focus:bg-emerald-50 dark:focus:bg-emerald-950/20"
                    onClick={() =>
                      setConfirmUserAction({
                        type: 'restore',
                        id: user.id,
                        fullName: user.full_name,
                      })
                    }
                  >
                    Khôi phục tài khoản
                  </DropdownMenuItem>
                </>
              ) : (
                <>
                  {canModify && (isAdmin || user.id === currentUser?.id) && (
                    <DropdownMenuItem
                      className="cursor-pointer"
                      onClick={() => navigate(`/users/${user.id}/activity`)}
                    >
                      Xem hoạt động
                    </DropdownMenuItem>
                  )}
                  {canUpdate && canModify && (isAdmin || user.id === currentUser?.id) && (
                    <DropdownMenuItem
                      className="cursor-pointer"
                      onClick={() => navigate(`/users/${user.id}/edit`)}
                    >
                      Chỉnh sửa
                    </DropdownMenuItem>
                  )}
                  {canDelete && canModify && user.id !== currentUser?.id && isAdmin && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="cursor-pointer text-destructive focus:bg-destructive/10"
                        onClick={() =>
                          setConfirmUserAction({
                            type: 'delete',
                            id: user.id,
                            fullName: user.full_name,
                          })
                        }
                      >
                        Xóa thành viên
                      </DropdownMenuItem>
                    </>
                  )}
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )
      },
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Thành viên</h2>
          <p className="text-muted-foreground">
            Quản lý tài khoản Quản trị viên, Tài khoản Khoa và Cộng tác viên.
          </p>
        </div>
        {canCreate && (
          <Button data-guide="users-create" className="cursor-pointer gap-1.5" onClick={() => navigate('/users/create')}>
            <Plus className="h-4 w-4" />
            Thêm thành viên
          </Button>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div data-guide="users-filters" className="flex flex-1 w-full sm:w-auto gap-4 flex-wrap">
          <Input
            placeholder="Tìm kiếm thành viên..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="max-w-xs"
          />
          <Select value={roleFilter} onValueChange={handleRoleFilterChange}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Chọn vai trò" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả vai trò</SelectItem>
              <SelectItem value="super_admin">Super Admin</SelectItem>
              <SelectItem value="admin">Quản trị viên</SelectItem>
              <SelectItem value="faculty_admin">Tài khoản Khoa</SelectItem>
              <SelectItem value="collaborator">Cộng tác viên</SelectItem>
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={handleStatusFilterChange}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Trạng thái" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả trạng thái</SelectItem>
              <SelectItem value="active">Hoạt động</SelectItem>
              <SelectItem value="inactive">Tạm khóa</SelectItem>
              <SelectItem value="deleted">Đã xóa</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {isLoading ? (
        <div className="flex h-[35vh] flex-col items-center justify-center space-y-4">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground animate-pulse">
            Đang tải danh sách thành viên...
          </p>
        </div>
      ) : (
        <div data-guide="users-table">
          <DataTable
            columns={columns}
            data={data?.items || []}
            pageSize={pageSize}
            totalCount={data?.total || 0}
            pageCount={data?.total_pages || 0}
            pageIndex={page}
            onPageChange={handlePageChange}
          />
        </div>
      )}

      <ConfirmDialog
        open={!!confirmUserAction}
        onOpenChange={(open) => !open && setConfirmUserAction(null)}
        title={
          confirmUserAction?.type === 'delete'
            ? 'Xác nhận xóa thành viên'
            : 'Xác nhận khôi phục thành viên'
        }
        description={
          confirmUserAction
            ? confirmUserAction.type === 'delete'
              ? `Bạn có chắc chắn muốn xóa thành viên "${confirmUserAction.fullName}"?`
              : `Bạn có chắc chắn muốn khôi phục thành viên "${confirmUserAction.fullName}"?`
            : ''
        }
        confirmText={confirmUserAction?.type === 'delete' ? 'Xóa' : 'Khôi phục'}
        variant={confirmUserAction?.type === 'delete' ? 'destructive' : 'default'}
        onConfirm={() => {
          if (confirmUserAction) {
            if (confirmUserAction.type === 'delete') {
              deleteMutation.mutate(confirmUserAction.id)
            } else {
              restoreMutation.mutate(confirmUserAction.id)
            }
            setConfirmUserAction(null)
          }
        }}
      />
    </div>
  )
}

export default UsersPage
