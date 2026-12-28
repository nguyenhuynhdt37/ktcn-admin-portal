import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import dayjs from 'dayjs'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/shared/components/ConfirmDialog'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/components/ui/card'
import { Switch } from '@/shared/components/ui/switch'
import { aiConfigService } from '../services/aiConfigService'
import type { AIConfig, AIConnection } from '../types'
import { showValidationDetail } from '../utils/errors'
import { taskLabel } from '../utils/labels'
import { ConnectionSheet } from './ConnectionSheet'

function TestStatus({ connection }: { connection: AIConnection }) {
  if (connection.needs_new_key) return <span className="text-destructive">Cần nhập lại khóa</span>
  if (!connection.last_test_at) return <span className="text-muted-foreground">Chưa kiểm tra</span>
  const time = dayjs(connection.last_test_at).format('HH:mm DD/MM')
  return connection.last_test_ok ? (
    <span className="text-emerald-700 dark:text-emerald-400">Kết nối tốt lúc {time}</span>
  ) : (
    <span className="text-destructive">
      Lỗi lúc {time}: {connection.last_test_message}
    </span>
  )
}

export function ConnectionList({ config }: { config: AIConfig }) {
  const queryClient = useQueryClient()
  const [editing, setEditing] = useState<AIConnection | undefined>()
  const [isSheetOpen, setIsSheetOpen] = useState(false)
  const [deleting, setDeleting] = useState<AIConnection | null>(null)

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['ai-config'] })
    queryClient.invalidateQueries({ queryKey: ['ai-settings'] })
    queryClient.invalidateQueries({ queryKey: ['ai-prices'] })
  }
  const toggle = useMutation({
    mutationFn: (connection: AIConnection) =>
      aiConfigService.updateConnection(connection.id, { is_enabled: !connection.is_enabled }),
    onSuccess: refresh,
    onError: showValidationDetail,
  })
  const remove = useMutation({
    mutationFn: (id: string) => aiConfigService.deleteConnection(id),
    onSuccess: () => {
      toast.success('Đã xóa kết nối.')
      refresh()
    },
    onError: showValidationDetail,
  })

  const openSheet = (connection?: AIConnection) => {
    setEditing(connection)
    setIsSheetOpen(true)
  }
  const providerLabel = (code: string) =>
    config.presets.find((preset) => preset.code === code)?.label ?? 'Tự cấu hình'
  const envTasks = config.tasks.filter((task) => task.connection_id === null)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Kết nối</CardTitle>
        <CardDescription>Thêm bao nhiêu khóa API tùy ý, rồi chọn kết nối cho từng việc ở trên.</CardDescription>
        <CardAction>
          <Button onClick={() => openSheet()}>
            <Plus className="h-4 w-4" />
            Thêm kết nối
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        <ul className="divide-y rounded-md border">
          <li className="flex flex-col gap-1 p-4 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium">Cổng mặc định</span>
              <span className="text-muted-foreground">.env, chỉ đọc</span>
              {envTasks.map((task) => (
                <Badge key={task.task} variant="secondary">
                  {task.label}
                </Badge>
              ))}
            </div>
            <span className="text-muted-foreground">{config.env_has_key ? 'Đã đặt khóa' : 'Chưa đặt khóa'}</span>
          </li>
          {config.connections.map((connection) => (
            <li key={connection.id} className="flex flex-col gap-3 p-4 text-sm sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium break-all">{connection.name}</span>
                  <span className="text-muted-foreground">{providerLabel(connection.provider)}</span>
                  {connection.used_by.map((task) => (
                    <Badge key={task} variant="secondary">
                      {taskLabel(task)}
                    </Badge>
                  ))}
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1">
                  <span className="text-muted-foreground">
                    {connection.has_key ? `Khóa ••••${connection.api_key_last4 ?? ''}` : 'Không có khóa'}
                  </span>
                  <TestStatus connection={connection} />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  aria-label={`Bật kết nối ${connection.name}`}
                  checked={connection.is_enabled}
                  disabled={toggle.isPending}
                  onCheckedChange={() => toggle.mutate(connection)}
                />
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Sửa hoặc kiểm tra ${connection.name}`}
                  onClick={() => openSheet(connection)}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Xóa ${connection.name}`}
                  onClick={() => setDeleting(connection)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </CardContent>

      <ConnectionSheet
        open={isSheetOpen}
        onOpenChange={setIsSheetOpen}
        presets={config.presets}
        connection={editing}
        canStoreKeys={config.can_store_keys}
      />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Xóa kết nối “${deleting?.name}”?`}
        description="Khóa API đã lưu sẽ bị xóa và không lấy lại được. Nhật ký cuộc gọi cũ vẫn được giữ."
        confirmText="Xóa kết nối"
        variant="destructive"
        onConfirm={() => deleting && remove.mutate(deleting.id)}
      />
    </Card>
  )
}
