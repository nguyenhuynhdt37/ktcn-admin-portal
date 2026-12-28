// Hai mã này là hai vị trí mà website đọc menu
const DEFAULT_MENUS = [
  { name: 'Menu đầu trang', code: 'header' },
  { name: 'Menu chân trang', code: 'footer' },
]

/** Các menu website cần mà hệ thống chưa có. */
export function missingDefaultMenus(menus: { code: string }[]) {
  return DEFAULT_MENUS.filter(({ code }) => !menus.some((menu) => menu.code === code))
}
