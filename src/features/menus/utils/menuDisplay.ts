type LayoutLike = {
  rows: { zones: { blocks: { type: string; source?: string }[] }[] }[]
} | null | undefined

/** Chân trang chỉ đọc menu `footer` khi có khối liên kết chọn nguồn "Menu footer". */
export function footerMenuInUse(...layouts: LayoutLike[]) {
  return layouts.some((layout) =>
    layout?.rows.some((row) =>
      row.zones.some((zone) =>
        zone.blocks.some((block) => block.type === 'links' && block.source === 'footer_menu')
      )
    )
  )
}

/** Chỉ giữ menu mà website hiển thị; dữ liệu của các menu khác vẫn còn. */
export function editableMenus<T extends { code: string }>(menus: T[], showFooter: boolean) {
  return menus.filter(({ code }) => code === 'header' || (code === 'footer' && showFooter))
}

const STATUS_WARNINGS: Record<string, string> = {
  INACTIVE: 'Đích đang tắt',
  SCHEDULED: 'Bài chưa tới lịch đăng',
  ARCHIVED: 'Bài đã lưu trữ',
  DRAFT: 'Bài còn là bản nháp',
  EXPIRED: 'Bài đã hết hạn',
  HIDDEN: 'Danh mục đang ẩn',
}

/** Cảnh báo khi đích của mục menu không xem được; đích đang hoạt động hoặc đã đăng thì không có. */
export function menuTargetWarning(status?: string | null) {
  if (!status || status === 'ACTIVE' || status === 'PUBLISHED') return null
  return STATUS_WARNINGS[status] ?? status
}
