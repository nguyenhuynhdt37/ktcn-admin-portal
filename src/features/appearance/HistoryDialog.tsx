import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/shared/components/ui/dialog'
import type { ChromeState } from './types'
export function HistoryDialog({
  state,
  disabled,
  onRestore,
  open,
  onOpenChange,
}: {
  state: ChromeState
  disabled: boolean
  onRestore: (version: number) => void
  /** When controlled, the dialog is opened from elsewhere (e.g. a menu) and renders no trigger. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
}) {
  const controlled = open !== undefined
  return (
    <Dialog {...(controlled ? { open, onOpenChange } : {})}>
      {!controlled && (
        <DialogTrigger asChild>
          <Button variant="outline" disabled={disabled}>
            Lịch sử xuất bản
          </Button>
        </DialogTrigger>
      )}
      <DialogContent showCloseButton={false} className="max-h-[85dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Lịch sử đã xuất bản</DialogTitle>
          <DialogDescription>
            Khôi phục chỉ chép phiên bản vào bản nháp. Hoàn tác/Làm lại chỉ áp dụng trong phiên
            chỉnh sửa hiện tại.
          </DialogDescription>
        </DialogHeader>
        {!state.versions.length ? (
          <p>Chưa có phiên bản đã xuất bản.</p>
        ) : (
          <ol className="flex flex-col gap-3">
            {state.versions.map((version) => (
              <li
                key={version.version}
                className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3"
              >
                <div>
                  <p className="font-medium">
                    Phiên bản {version.version}
                    {version.version === state.published_version ? ' · Đang công khai' : ''}
                  </p>
                  <p className="break-words text-xs text-muted-foreground">
                    {new Date(version.published_at).toLocaleString('vi-VN')} ·{' '}
                    {version.published_by}
                  </p>
                </div>
                <Button
                  variant="outline"
                  disabled={disabled}
                  onClick={() => onRestore(version.version)}
                >
                  Khôi phục bản nháp
                </Button>
              </li>
            ))}
          </ol>
        )}
        <DialogClose asChild>
          <Button variant="outline">Đóng lịch sử</Button>
        </DialogClose>
      </DialogContent>
    </Dialog>
  )
}
