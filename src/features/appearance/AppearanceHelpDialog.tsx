import { HelpCircle } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/shared/components/ui/dialog'
import type { AppearanceTabKey } from './site-info'

const HELP_CONTENT: Record<
  AppearanceTabKey,
  {
    title: string
    subtitle: string
    items: { heading: string; detail: string }[]
  }
> = {
  'header-footer': {
    title: 'Hướng dẫn nhanh — Thiết kế Header & Footer',
    subtitle: 'Trình dựng bố cục trực quan dành cho giao diện chính cet-v2.',
    items: [
      {
        heading: 'Kéo thả Hàng, Vùng & Khối',
        detail:
          'Chọn tab Cấu trúc để sắp xếp hàng/vùng, bấm "Thêm khối" (hoặc kéo từ thư viện vào vùng đang chọn), và mở tab "Thuộc tính" để sửa nhãn, liên kết, kích thước.',
      },
      {
        heading: 'Quy trình Lưu bản nháp → Xuất bản',
        detail:
          '"Lưu bản nháp" chỉ lưu trên máy chủ quản trị, chưa đổi trang công khai. Nhấn "Xuất bản…" để áp dụng ngay ra website (cache tự động làm mới tức thì).',
      },
      {
        heading: 'Phím tắt & Hoàn tác',
        detail:
          'Nhấn Ctrl/Cmd + Z để hoàn tác, Ctrl + Shift + Z (hoặc Ctrl + Y) để làm lại khi con trỏ ở ngoài ô nhập liệu. Mở "Lịch sử" để khôi phục các phiên bản đã xuất bản trước đó.',
      },
    ],
  },
  'theme-effects': {
    title: 'Hướng dẫn nhanh — Màu sắc & Hiệu ứng ngày lễ',
    subtitle: 'Đồng bộ màu sắc nhận diện và không khí sự kiện trên toàn website.',
    items: [
      {
        heading: 'Bảng màu chủ đạo (SSR không chớp màu)',
        detail:
          'Chọn 1 trong 6 bảng màu chuẩn học thuật hoặc nhập mã HEX riêng (#RRGGBB). Nút đổi màu nổi ngoài trang khách đã được gỡ bỏ để giữ nhận diện thống nhất.',
      },
      {
        heading: 'Chế độ Hiệu ứng ngày lễ',
        detail:
          '"Tắt": không tải bundle hiệu ứng. "Bật ngay": kích hoạt tức thì dịp đang chọn. "Hẹn ngày": tự bật trong khoảng Từ ngày → Đến ngày hoặc tự nhận diện dịp lễ lớn.',
      },
      {
        heading: 'Lưu ý trải nghiệm trang giáo dục',
        detail:
          'Nên ưu tiên mức độ "Tinh tế (Khuyên dùng)" để không gây rối mắt khi đọc tin. Khách truy cập có thể đóng nhanh dải lời chúc (lưu trong phiên duyệt web) và hệ thống tự tắt chuyển động nếu thiết bị bật giảm chuyển động.',
      },
    ],
  },
  'site-info': {
    title: 'Hướng dẫn nhanh — Thông tin chung',
    subtitle: 'Nhập một lần, các khối ở Header, Footer và trang chủ tự lấy theo.',
    items: [
      {
        heading: 'Khác gì với tab Header & Footer?',
        detail:
          'Tab này giữ nội dung: logo, tên, số điện thoại, liên kết. Tab Header & Footer quyết định nội dung đó hiện ở đâu, cỡ và màu ra sao.',
      },
      {
        heading: 'Sửa ở đây mà website không đổi?',
        detail:
          'Khối có thể đã nhập nội dung riêng. Mở khối ở tab Header & Footer và xóa phần nhập riêng để khối lấy lại từ Thông tin chung.',
      },
      {
        heading: 'Logo',
        detail:
          'Hỗ trợ PNG, WebP, JPG hoặc SVG nền trong suốt (tối đa 10 MB). Cỡ logo chỉnh trong khối Thương hiệu, thẻ Hiển thị.',
      },
      {
        heading: 'Lối tắt trang chủ',
        detail: 'Tối đa 12 nút. Dùng mũi tên Lên/Xuống để đổi thứ tự hiển thị.',
      },
      {
        heading: 'Biến {year} ở dòng bản quyền',
        detail: 'Chèn {year} để website tự thay bằng năm hiện tại.',
      },
    ],
  },
}

export function AppearanceHelpDialog({ activeTab }: { activeTab: AppearanceTabKey }) {
  const content = HELP_CONTENT[activeTab]

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="h-9 w-9 shrink-0 rounded-full cursor-pointer"
          title="Hướng dẫn nhanh theo tab đang mở"
          aria-label="Hướng dẫn nhanh"
        >
          <HelpCircle className="h-4 w-4 text-primary" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <HelpCircle className="h-4.5 w-4.5 text-primary shrink-0" />
            {content.title}
          </DialogTitle>
          <DialogDescription className="text-xs">{content.subtitle}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-1">
          {content.items.map((item) => (
            <div key={item.heading} className="rounded-lg border bg-muted/25 p-3 space-y-1">
              <h4 className="text-xs font-semibold text-foreground">{item.heading}</h4>
              <p className="text-xs leading-relaxed text-muted-foreground">{item.detail}</p>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
