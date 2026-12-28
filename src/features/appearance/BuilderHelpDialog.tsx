import {
  Eye,
  HelpCircle,
  Monitor,
  MoreHorizontal,
  Pencil,
  Redo2,
  Smartphone,
  Tablet,
  Undo2,
} from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/shared/components/ui/dialog'

const STEPS = [
  {
    title: 'Chọn vị trí',
    detail: 'Bấm vào một khối trên bản xem trước, hoặc chọn hàng / vùng ở tab Cấu trúc.',
  },
  {
    title: 'Thêm khối',
    detail: 'Mở tab Thêm khối, bấm + để thêm vào vùng đang chọn hoặc kéo khối thả vào vùng.',
  },
  {
    title: 'Chỉnh thuộc tính',
    detail: 'Tab Thuộc tính: sửa chữ VI/EN, đường dẫn, ảnh, màu và ẩn/hiện theo thiết bị.',
  },
  {
    title: 'Lưu rồi Xuất bản',
    detail: 'Lưu nháp chưa đổi website. Chỉ khi bấm Xuất bản thì khách truy cập mới thấy.',
  },
]

const TOOLS = [
  {
    icons: [Monitor, Tablet, Smartphone],
    label: 'Xem trước theo máy tính / máy tính bảng / điện thoại',
  },
  { icons: [Pencil, Eye], label: 'Chế độ sửa (bấm để chọn khối) / xem tương tác như khách' },
  { icons: [Undo2, Redo2], label: 'Hoàn tác / làm lại trong phiên (Ctrl+Z / Ctrl+Y)' },
  { icons: [MoreHorizontal], label: 'Lịch sử xuất bản, nạp bố cục gốc, gỡ xuất bản' },
]

export function BuilderHelpDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8 rounded-full"
          title="Hướng dẫn sử dụng trình thiết kế"
          aria-label="Hướng dẫn sử dụng trình thiết kế"
        >
          <HelpCircle className="h-4.5 w-4.5 text-primary" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <HelpCircle className="h-4.5 w-4.5 shrink-0 text-primary" />
            Cách dùng trình thiết kế Header & Footer
          </DialogTitle>
          <DialogDescription className="text-xs">
            Bố cục gồm Hàng → Vùng → Khối. Mọi thay đổi hiện ngay trên bản xem trước.
          </DialogDescription>
        </DialogHeader>
        <ol className="grid gap-2 sm:grid-cols-2">
          {STEPS.map((step, i) => (
            <li key={step.title} className="flex gap-2.5 rounded-lg border bg-muted/25 p-3">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
                {i + 1}
              </span>
              <div className="space-y-0.5">
                <p className="text-xs font-semibold">{step.title}</p>
                <p className="text-xs leading-relaxed text-muted-foreground">{step.detail}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="space-y-1.5 border-t pt-3">
          <p className="text-xs font-semibold">Các nút trên thanh công cụ</p>
          <ul className="space-y-1.5">
            {TOOLS.map((tool) => (
              <li
                key={tool.label}
                className="flex items-center gap-3 text-xs text-muted-foreground"
              >
                <span className="flex w-16 shrink-0 items-center gap-1 text-foreground">
                  {tool.icons.map((Icon, i) => (
                    <Icon key={i} className="h-4 w-4" aria-hidden />
                  ))}
                </span>
                {tool.label}
              </li>
            ))}
          </ul>
        </div>
      </DialogContent>
    </Dialog>
  )
}
