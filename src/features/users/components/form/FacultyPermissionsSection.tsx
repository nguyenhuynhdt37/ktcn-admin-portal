import { useQuery } from '@tanstack/react-query'
import { AutocompleteSelect } from '@/features/articles/components/AutocompleteSelect'
import { articleService } from '@/features/articles/services/articleService'
import { Button } from '@/shared/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card'
import { Checkbox } from '@/shared/components/ui/checkbox'
import { Label } from '@/shared/components/ui/label'
import { FACULTY_PERMISSIONS, type CmsModule, type FacultyPermission } from '@/stores/authStore'

const permissionLabels: Record<CmsModule, string> = {
  article: 'Viết và quản lý bài viết',
  department: 'Chỉnh sửa thông tin Khoa / Bộ môn',
  staff: 'Quản lý giảng viên',
  gallery: 'Quản lý album ảnh',
  program: 'Quản lý chương trình đào tạo',
}

interface Props {
  canManagePrograms: boolean
  setCanManagePrograms: (enabled: boolean) => void
  categoryIds: string[] | null
  setCategoryIds: (ids: string[] | null) => void
  permissions: readonly FacultyPermission[]
  setPermissions: (permissions: FacultyPermission[]) => void
}

export function FacultyPermissionsSection({
  canManagePrograms,
  setCanManagePrograms,
  categoryIds,
  setCategoryIds,
  permissions,
  setPermissions,
}: Props) {
  const canWriteArticles = permissions.includes('article')
  const categories = useQuery({
    queryKey: ['categories'],
    queryFn: articleService.listCategories,
    enabled: canWriteArticles && categoryIds !== null,
  })
  const options = (categories.data ?? []).map(({ id, name }) => ({ id, label: name }))
  for (const id of categoryIds ?? []) {
    if (!options.some((option) => option.id === id)) {
      options.push({ id, label: 'Danh mục không còn khả dụng' })
    }
  }

  return (
    <Card data-guide="user-permissions">
      <CardHeader>
        <CardTitle className="text-base">Phân quyền tài khoản Khoa</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <p className="text-sm text-muted-foreground">
          Chọn các chức năng tài khoản này được sử dụng trong phạm vi Khoa và đơn vị trực thuộc.
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {([...FACULTY_PERMISSIONS, 'program'] as const).map((permission) => (
            <Label
              key={permission}
              htmlFor={`faculty-permission-${permission}`}
              className="min-h-11 cursor-pointer gap-3 rounded-md border px-3 py-2 leading-snug hover:bg-muted/50"
            >
              <Checkbox
                id={`faculty-permission-${permission}`}
                checked={permission === 'program' ? canManagePrograms : permissions.includes(permission)}
                onCheckedChange={(checked) => {
                  if (permission === 'program') {
                    setCanManagePrograms(checked === true)
                  } else {
                    setPermissions(
                      checked === true
                        ? FACULTY_PERMISSIONS.filter((item) => item === permission || permissions.includes(item))
                        : permissions.filter((item) => item !== permission)
                    )
                  }
                }}
              />
              {permissionLabels[permission]}
            </Label>
          ))}
        </div>
        {canWriteArticles && (
          <div className="space-y-3 border-t pt-4">
            <Label htmlFor="faculty-all-categories" className="cursor-pointer gap-3 leading-snug">
              <Checkbox
              id="faculty-all-categories"
              checked={categoryIds === null}
                onCheckedChange={(all) => setCategoryIds(all === true ? null : [])}
              />
              Cho phép viết bài trong mọi danh mục
            </Label>
          {categoryIds !== null && (
            <>
              <AutocompleteSelect
                multiple
                ariaLabel="Danh mục được phép viết bài"
                placeholder={categories.isLoading ? 'Đang tải danh mục…' : 'Chọn danh mục được phép viết bài'}
                options={options}
                value={categoryIds}
                onChange={setCategoryIds}
                disabled={categories.isLoading || categories.isError}
              />
              {categories.isError ? (
                <Button type="button" variant="outline" size="sm" onClick={() => categories.refetch()}>
                  Thử tải lại danh mục
                </Button>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Tài khoản có thể lưu bản nháp chưa phân loại. Để xuất bản, tài khoản cần chọn một danh mục đã được cấp quyền.
                </p>
              )}
            </>
          )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
