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

export type AppearanceTabKey =
  | 'header-footer'
  | 'theme-effects'
  | 'branding'
  | 'contact-links'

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
  branding: {
    title: 'Hướng dẫn nhanh — Logo & Nhận diện',
    subtitle: 'Quản lý hình ảnh thương hiệu và thuộc tính hỗ trợ tiếp cận / SEO.',
    items: [
      {
        heading: 'Logo Header, Footer & Ảnh Fanpage',
        detail:
          'Hỗ trợ PNG, WebP, JPG hoặc SVG nền trong suốt (tối đa 10 MB). Nếu để trống Logo Footer, hệ thống tự động dùng theo Logo chính.',
      },
      {
        heading: 'Kích thước hiển thị linh hoạt',
        detail:
          'Kéo thanh trượt chiều rộng (80–600px) và chiều cao (24–120px) để căn chỉnh trên Desktop; trên màn hình di động logo tự thu gọn để không che thanh menu.',
      },
      {
        heading: 'Tên đơn vị & Văn bản thay thế (Alt Text)',
        detail:
          'Nhập đầy đủ cả Tiếng Việt và Tiếng Anh để đồng bộ cho trình đọc màn hình, công cụ tìm kiếm (SEO) và khi khách chuyển ngôn ngữ VI/EN.',
      },
    ],
  },
  'contact-links': {
    title: 'Hướng dẫn nhanh — Liên hệ, Lối tắt & Bản quyền',
    subtitle: 'Thông tin liên hệ chuẩn hóa, thanh lối tắt trang chủ và chân trang.',
    items: [
      {
        heading: 'Thông tin liên hệ & Mạng xã hội',
        detail:
          'Địa chỉ, điện thoại, email và đường dẫn Fanpage/Messenger được đồng bộ tự động lên TopBar, Footer và dữ liệu tham chiếu của Trợ lý ảo.',
      },
      {
        heading: 'Lối tắt trang chủ (Home Shortcuts)',
        detail:
          'Tối đa 12 nút biểu tượng ngay dưới banner trang chủ (Lịch tuần, Thư điện tử, Văn bản – Biểu mẫu...). Dùng mũi tên Lên/Xuống để đổi thứ tự hiển thị.',
      },
      {
        heading: 'Biến tự động {year} ở Thanh bản quyền',
        detail:
          'Chèn {year} vào dòng bản quyền (ví dụ: "© {year} Trường Kỹ thuật và Công nghệ") để website tự động cập nhật năm hiện tại mỗi dịp sang năm mới.',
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
