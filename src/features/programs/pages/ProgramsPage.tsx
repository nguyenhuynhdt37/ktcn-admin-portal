import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useSearchParams } from 'react-router'
import {
  BookOpen,
  CheckCircle2,
  ChevronRight,
  GraduationCap,
  Pencil,
  Plus,
  RefreshCw,
  Search,
} from 'lucide-react'
import { toast } from 'sonner'
import { departmentService } from '@/features/departments/services/departmentService'
import { isFacultyAdmin, useAuthStore } from '@/stores/authStore'
import { programService } from '../services/programService'
import { useDebounce } from '@/shared/hooks/useDebounce'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'

export function ProgramsPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const departmentFilter = searchParams.get('department_id') || undefined
  const queryClient = useQueryClient()
  const user = useAuthStore((s) => s.user)
  const isFaculty = isFacultyAdmin(user)

  const [search, setSearch] = useState('')
  const [createOpen, setCreateOpen] = useState(false)
  const [newNameVi, setNewNameVi] = useState('')
  const [newNameEn, setNewNameEn] = useState('')
  const [newCode, setNewCode] = useState('')
  const [newDegreeLevel, setNewDegreeLevel] = useState('bachelor')
  const [newDepartmentId, setNewDepartmentId] = useState('')

  const debouncedSearch = useDebounce(search.trim(), 300)
  const { data, isLoading, isError, isFetching, refetch } = useQuery({
    queryKey: ['programs', debouncedSearch, departmentFilter],
    queryFn: () =>
      programService.list({
        page: 1,
        page_size: 100,
        department_id: departmentFilter,
        search: debouncedSearch || undefined,
      }),
  })

  const { data: deptData, isLoading: departmentsLoading, isError: departmentsError } = useQuery({
    queryKey: ['departments-for-program-create'],
    queryFn: () => departmentService.list({ page: 1, page_size: 200, is_active: true }),
    enabled: createOpen,
  })

  const departments = deptData?.items || []
  const preferredDepartmentId = newDepartmentId || departmentFilter || (isFaculty ? user?.department_id : null)
  const effectiveDepartmentId = departments.find(({ id }) => id === preferredDepartmentId)?.id
    || departments[0]?.id
    || ''

  function openCreateDialog() {
    setNewDepartmentId('')
    setCreateOpen(true)
  }

  const createMutation = useMutation({
    mutationFn: () =>
      programService.create({
        department_id: effectiveDepartmentId,
        code: newCode.trim() || null,
        degree_level: newDegreeLevel,
        is_active: true,
        is_published: false,
        translations: {
          vi: { name: newNameVi.trim() },
          ...(newNameEn.trim() ? { en: { name: newNameEn.trim() } } : {}),
        },
      }),
    onSuccess: (created) => {
      toast.success('Đã tạo chương trình đào tạo mới')
      queryClient.invalidateQueries({ queryKey: ['programs'] })
      setCreateOpen(false)
      setNewNameVi('')
      setNewNameEn('')
      setNewCode('')
      navigate(`/programs/${created.id}/edit`)
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error
          ?.message || 'Không thể tạo chương trình đào tạo'
      toast.error(msg)
    },
  })

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 border-b pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <BookOpen className="size-6 text-primary" />
            <h1 className="text-2xl font-bold">Chương trình đào tạo</h1>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Quản lý hồ sơ, phiên bản, tài liệu và khung học phần công bố trên website.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <CheckCircle2 className="size-4 text-emerald-600" />
            {data?.total ?? 0} chương trình
          </span>
          <Button data-guide="programs-create" size="sm" className="cursor-pointer" onClick={openCreateDialog}>
            <Plus className="size-4" />
            Thêm chương trình đào tạo
          </Button>
        </div>
      </header>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label data-guide="programs-search" className="relative block w-full sm:max-w-md">
          <span className="sr-only">Tìm chương trình</span>
          <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Tìm theo tên hoặc mã ngành"
            className="pl-9"
          />
        </label>
        {departmentFilter && (
          <Button asChild variant="outline" className="sm:ml-auto">
            <Link to="/programs">Xem tất cả đơn vị</Link>
          </Button>
        )}
        <Button
          variant="outline"
          size="icon"
          onClick={() => refetch()}
          disabled={isFetching}
          title="Tải lại dữ liệu"
        >
          <RefreshCw className={isFetching ? 'animate-spin' : ''} />
          <span className="sr-only">Tải lại dữ liệu</span>
        </Button>
      </div>

      <div data-guide="programs-list" className="overflow-hidden rounded-md border bg-card">
        <div className="grid grid-cols-[minmax(0,1fr)_120px] border-b bg-muted/40 px-4 py-2 text-xs font-semibold uppercase text-muted-foreground sm:grid-cols-[120px_minmax(0,1fr)_150px_150px_120px]">
          <span className="hidden sm:block">Mã ngành</span>
          <span>Chương trình</span>
          <span className="hidden sm:block">Trình độ</span>
          <span className="hidden sm:block">Trạng thái</span>
          <span className="text-right">Thao tác</span>
        </div>

        {isLoading ? (
          <div className="px-4 py-16 text-center text-sm text-muted-foreground">
            Đang tải chương trình đào tạo...
          </div>
        ) : isError ? (
          <div className="px-4 py-16 text-center">
            <p className="text-sm font-medium text-destructive">Không thể tải dữ liệu.</p>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => refetch()}>
              Thử lại
            </Button>
          </div>
        ) : data?.items.length ? (
          data.items.map((program) => (
            <button
              key={program.id}
              type="button"
              onClick={() => navigate(`/programs/${program.id}/edit`)}
              className="grid w-full grid-cols-[minmax(0,1fr)_120px] items-center gap-3 border-b px-4 py-4 text-left transition-colors last:border-b-0 hover:bg-muted/30 sm:grid-cols-[120px_minmax(0,1fr)_150px_150px_120px]"
            >
              <span className="hidden font-mono text-sm font-semibold sm:block">
                {program.code || '—'}
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-2 font-semibold">
                  <GraduationCap className="size-4 shrink-0 text-primary" />
                  <span className="truncate">{program.name}</span>
                </span>
                <span className="mt-1 block truncate text-xs text-muted-foreground">
                  {program.translations.en?.name || program.slug}
                </span>
                <span className="mt-1 block font-mono text-xs text-muted-foreground sm:hidden">
                  {program.code || 'Chưa có mã ngành'}
                </span>
              </span>
              <span className="hidden text-sm text-muted-foreground sm:block">
                {{ bachelor: 'Đại học', master: 'Thạc sĩ', doctorate: 'Tiến sĩ' }[
                  program.degree_level
                ] ?? program.degree_level}
              </span>
              <span className="hidden items-center gap-2 sm:flex">
                <Badge
                  variant={program.is_published ? 'default' : 'secondary'}
                  className={program.is_published ? 'bg-emerald-600' : ''}
                >
                  {program.is_published ? 'Đã công bố' : 'Bản nháp'}
                </Badge>
              </span>
              <span className="flex items-center justify-end gap-2 text-sm font-medium text-primary">
                <Pencil className="size-4" />
                <span className="hidden sm:inline">Chỉnh sửa</span>
                <ChevronRight className="size-4" />
              </span>
            </button>
          ))
        ) : (
          <div className="px-4 py-16 text-center text-sm text-muted-foreground">
            Không tìm thấy chương trình phù hợp.
          </div>
        )}
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Thêm chương trình đào tạo</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="program-create-department">Khoa / Đơn vị quản lý *</Label>
              <select
                id="program-create-department"
                value={effectiveDepartmentId}
                disabled={departmentsLoading || departments.length <= 1}
                onChange={(e) => setNewDepartmentId(e.target.value)}
                className="h-9 w-full rounded-md border bg-background px-3 text-sm disabled:opacity-70"
              >
                {!departments.length && (
                  <option value="">
                    {departmentsLoading ? 'Đang tải đơn vị…' : departmentsError ? 'Không thể tải đơn vị' : 'Không có đơn vị khả dụng'}
                  </option>
                )}
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Mã ngành</Label>
                <Input
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value)}
                  placeholder="Ví dụ: 7480201"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Trình độ</Label>
                <select
                  value={newDegreeLevel}
                  onChange={(e) => setNewDegreeLevel(e.target.value)}
                  className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                >
                  <option value="bachelor">Đại học</option>
                  <option value="master">Thạc sĩ</option>
                  <option value="doctorate">Tiến sĩ</option>
                </select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Tên chương trình (Tiếng Việt) *</Label>
              <Input
                value={newNameVi}
                onChange={(e) => setNewNameVi(e.target.value)}
                placeholder="Ví dụ: Công nghệ thông tin"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Tên chương trình (English)</Label>
              <Input
                value={newNameEn}
                onChange={(e) => setNewNameEn(e.target.value)}
                placeholder="Example: Information Technology"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Hủy
            </Button>
            <Button
              disabled={!newNameVi.trim() || !effectiveDepartmentId || createMutation.isPending}
              onClick={() => createMutation.mutate()}
            >
              {createMutation.isPending ? 'Đang tạo...' : 'Tạo & Mở chỉnh sửa'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
