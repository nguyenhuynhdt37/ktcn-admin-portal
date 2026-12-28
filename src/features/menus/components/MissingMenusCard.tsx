import { useMutation } from '@tanstack/react-query'
import { Loader2, Menu as MenuIcon, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/shared/components/ui/button'
import { Card, CardContent } from '@/shared/components/ui/card'
import { menusService } from '../services/menusService'

/**
 * Hiển thị khi còn thiếu menu mà website cần. Chỉ tạo menu còn thiếu, nên nếu lỗi giữa chừng
 * thì bấm lại là tạo tiếp phần còn lại.
 */
export function MissingMenusCard({
  missing,
  isEmpty,
  onCreated,
}: {
  missing: { name: string; code: string }[]
  isEmpty: boolean
  onCreated: () => unknown
}) {
  const names = missing.map((menu) => menu.name.toLowerCase()).join(' và ')
  const createMutation = useMutation({
    mutationFn: async () => {
      for (const menu of missing) await menusService.create(menu)
    },
    onSuccess: () => toast.success(`Đã tạo ${names}`),
    onError: () => toast.error('Tạo menu thất bại. Vui lòng thử lại.'),
    onSettled: () => onCreated(),
  })

  return (
    <Card className="border-border border-dashed bg-muted/10 shadow-none">
      <CardContent className="flex flex-col items-center justify-center p-8 text-center">
        <MenuIcon className="h-10 w-10 opacity-30 mb-3 text-muted-foreground" />
        <h3 className="font-semibold text-foreground">{isEmpty ? 'Chưa có menu nào' : `Chưa có ${names}`}</h3>
        <p className="text-muted-foreground text-sm max-w-md mt-1">
          Tạo {names}, sau đó thêm các mục liên kết để hiển thị trên website.
        </p>
        <Button
          size="sm"
          className="mt-4 gap-1"
          onClick={() => createMutation.mutate()}
          disabled={createMutation.isPending}
        >
          {createMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          Tạo {names}
        </Button>
      </CardContent>
    </Card>
  )
}
