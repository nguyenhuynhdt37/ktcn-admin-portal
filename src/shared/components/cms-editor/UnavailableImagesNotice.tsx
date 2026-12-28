import { ImageOff } from 'lucide-react'
import { countUnavailableImages } from '@/shared/utils/contentImages'

/** Nhắc người soạn thay các ảnh mà độc giả không xem được. Không chặn việc lưu bài. */
export function UnavailableImagesNotice({ html }: { html: string }) {
  const count = countUnavailableImages(html)
  if (!count) return null
  return (
    <p
      role="status"
      className="flex items-start gap-2 border-b border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900"
    >
      <ImageOff className="mt-0.5 h-4 w-4 shrink-0" />
      <span>
        <b>{count} ảnh độc giả sẽ không xem được</b> vì đang lấy từ Facebook, từ máy tính của bạn hoặc từ
        website cũ. Hãy xóa các ảnh này rồi dùng nút chèn ảnh để tải lên lại.
      </span>
    </p>
  )
}
