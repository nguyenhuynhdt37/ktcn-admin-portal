import { allowed, chromeBlockSchema, chromeStructureSchema } from './schema.ts'
import type { ChromeBlock, ChromeLayout, ChromeRow } from './schema.ts'
export type ChromeZone = ChromeRow['zones'][number]
export type BlockType = ChromeBlock['type']
export type RowKind = ChromeRow['kind']
export const blockLabels: Record<BlockType, string> = {
  brand: 'Thương hiệu',
  logo: 'Logo',
  image: 'Hình ảnh',
  navigation: 'Menu điều hướng',
  search: 'Tìm kiếm',
  language_switcher: 'Đổi ngôn ngữ',
  admin_login: 'Đăng nhập quản trị',
  contact: 'Liên hệ',
  link: 'Liên kết',
  links: 'Danh sách liên kết',
  text: 'Văn bản',
  button: 'Nút liên kết',
  social: 'Mạng xã hội',
  copyright: 'Bản quyền',
  statistics: 'Thống kê',
  divider: 'Đường phân cách',
  spacer: 'Khoảng trống',
}
export const rowLabels: Record<RowKind, string> = {
  topbar: 'Thanh trên',
  brandbar: 'Thanh thương hiệu',
  navbar: 'Thanh điều hướng',
  columns: 'Hàng nhiều cột',
  bottom: 'Thanh cuối',
}
export const newId = () => crypto.randomUUID()
export const zones = (layout: ChromeLayout) =>
  layout.rows.flatMap((row) =>
    row.zones.map((zone, i) => ({
      row,
      zone,
      name: `${rowLabels[row.kind]} ${layout.rows.indexOf(row) + 1} · Vùng ${i + 1}`,
    }))
  )
export function findBlock(layout: ChromeLayout, id: string) {
  for (const entry of zones(layout)) {
    const index = entry.zone.blocks.findIndex((block) => block.id === id)
    if (index !== -1) return { ...entry, block: entry.zone.blocks[index], index }
  }
}
function accepted(original: ChromeLayout, next: ChromeLayout): ChromeLayout {
  if (JSON.stringify(original) === JSON.stringify(next)) return original
  if (
    new TextEncoder().encode(JSON.stringify(next)).length > 100_000 &&
    new TextEncoder().encode(JSON.stringify(next)).length >
      new TextEncoder().encode(JSON.stringify(original)).length
  )
    return original
  return chromeStructureSchema.safeParse(next).success ? next : original
}

export function withAdminLoginBlock(layout: ChromeLayout): ChromeLayout {
  const topbar = layout.rows.find((row) => row.kind === 'topbar')
  const lastZone = topbar?.zones.at(-1)
  if (!lastZone || zones(layout).some(({ zone }) =>
    zone.blocks.some((block) => block.type === 'admin_login')
  )) return layout

  const next = structuredClone(layout)
  const nextZone = next.rows.find((row) => row.id === topbar?.id)?.zones.at(-1)
  if (!nextZone) return layout
  nextZone.blocks.push(chromeBlockSchema.parse({
    id: findBlock(layout, 'h-admin-login') ? newId() : 'h-admin-login',
    type: 'admin_login',
  }))
  return accepted(layout, next)
}
export function canAdd(layout: ChromeLayout, zoneId: string, type: BlockType) {
  const target = zones(layout).find((item) => item.zone.id === zoneId)
  if (!target || !allowed[target.row.kind].includes(type) || target.zone.blocks.length >= 20)
    return false
  const blocks = zones(layout).flatMap((item) => item.zone.blocks)
  return (
    blocks.length < 60 &&
    (!['navigation', 'search', 'language_switcher', 'brand', 'admin_login'].includes(type) ||
      !blocks.some((b) => b.type === type))
  )
}
export function addBlock(layout: ChromeLayout, zoneId: string, type: BlockType, index?: number) {
  if (!canAdd(layout, zoneId, type)) return layout
  const next = structuredClone(layout)
  const zone = zones(next).find((item) => item.zone.id === zoneId)!.zone
  zone.blocks.splice(index ?? zone.blocks.length, 0, chromeBlockSchema.parse({ id: newId(), type }))
  return accepted(layout, next)
}
export function canMoveBlock(layout: ChromeLayout, id: string, zoneId: string) {
  const from = findBlock(layout, id)
  const to = zones(layout).find((item) => item.zone.id === zoneId)
  return (
    !!from &&
    !!to &&
    allowed[to.row.kind].includes(from.block.type) &&
    (from.zone.id === zoneId || to.zone.blocks.length < 20)
  )
}
export function moveBlock(layout: ChromeLayout, id: string, zoneId: string, index: number) {
  if (!canMoveBlock(layout, id, zoneId)) return layout
  const next = structuredClone(layout)
  const from = findBlock(next, id)
  const to = zones(next).find((item) => item.zone.id === zoneId)
  if (!from || !to || !allowed[to.row.kind].includes(from.block.type)) return layout
  from.zone.blocks.splice(from.index, 1)
  to.zone.blocks.splice(Math.max(0, Math.min(index, to.zone.blocks.length)), 0, from.block)
  return accepted(layout, next)
}
export function duplicateBlock(layout: ChromeLayout, id: string) {
  const next = structuredClone(layout)
  const entry = findBlock(next, id)
  if (!entry || !canAdd(layout, entry.zone.id, entry.block.type)) return layout
  entry.zone.blocks.splice(entry.index + 1, 0, { ...structuredClone(entry.block), id: newId() })
  return accepted(layout, next)
}
export function removeBlock(layout: ChromeLayout, id: string) {
  const next = structuredClone(layout)
  const entry = findBlock(next, id)
  if (!entry) return layout
  entry.zone.blocks.splice(entry.index, 1)
  return next
}
export function deleteFocus(layout: ChromeLayout, id: string) {
  const entry = findBlock(layout, id)
  return entry
    ? (entry.zone.blocks[entry.index + 1]?.id ??
        entry.zone.blocks[entry.index - 1]?.id ??
        `add-${entry.zone.id}`)
    : null
}
export function moveRow(layout: ChromeLayout, id: string, index: number) {
  const next = structuredClone(layout)
  const from = next.rows.findIndex((row) => row.id === id)
  if (from < 0 || index < 0 || index >= next.rows.length) return layout
  next.rows.splice(index, 0, next.rows.splice(from, 1)[0])
  return accepted(layout, next)
}
export function addRow(layout: ChromeLayout, kind: RowKind) {
  const count = kind === 'columns' ? 3 : ['topbar', 'brandbar'].includes(kind) ? 2 : 1
  const row: ChromeRow = {
    id: newId(),
    kind,
    background: null,
    color: null,
    padding_y: null,
    zones: Array.from({ length: count }, () => ({ id: newId(), width: null, blocks: [] })),
  }
  const next = structuredClone(layout)
  const navbar = next.rows.findIndex((r) => r.kind === 'navbar')
  next.rows.splice(navbar < 0 ? next.rows.length : navbar, 0, row)
  return accepted(layout, next)
}
export function removeRow(layout: ChromeLayout, id: string) {
  return { ...layout, rows: layout.rows.filter((row) => row.id !== id) }
}
export function addZone(layout: ChromeLayout, rowId: string) {
  const next = structuredClone(layout)
  const row = next.rows.find((r) => r.id === rowId)
  if (!row || row.kind !== 'columns') return layout
  row.zones.push({ id: newId(), width: null, blocks: [] })
  return accepted(layout, next)
}
export function removeZone(layout: ChromeLayout, zoneId: string) {
  const next = structuredClone(layout)
  const entry = zones(next).find((item) => item.zone.id === zoneId)
  if (!entry || entry.row.kind !== 'columns' || entry.row.zones.length <= 1) return layout
  const index = entry.row.zones.indexOf(entry.zone)
  const target = entry.row.zones[index - 1] ?? entry.row.zones[1]
  if (index === 0) target.blocks.unshift(...entry.zone.blocks)
  else target.blocks.push(...entry.zone.blocks)
  entry.row.zones.splice(index, 1)
  return accepted(layout, next)
}

export function paletteAvailability(layout: ChromeLayout, zoneId: string, type: BlockType) {
  return {
    drag: zones(layout).some(({ zone }) => canAdd(layout, zone.id, type)),
    add: canAdd(layout, zoneId, type),
  }
}
export function keyboardNeighbor(
  layout: ChromeLayout,
  activeId: string,
  overId: string | null,
  delta: -1 | 1
) {
  const from = findBlock(layout, activeId)
  const over = findBlock(layout, overId ?? activeId)
  if (from && over && from.zone.id === over.zone.id)
    return over.zone.blocks[over.index + delta]?.id ?? null
  const index = layout.rows.findIndex((row) => row.id === (overId ?? activeId))
  if (!layout.rows.some((row) => row.id === activeId) || index < 0) return null
  const target = layout.rows[index + delta]
  return target && (target.id === activeId || moveRow(layout, activeId, index + delta) !== layout)
    ? target.id
    : layout.rows[index].id
}
