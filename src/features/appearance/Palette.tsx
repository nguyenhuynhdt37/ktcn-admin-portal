import { useDraggable } from '@dnd-kit/core'
import { useId, useState } from 'react'
import { Input } from '@/shared/components/ui/input'
import {
  AlignLeft,
  Award,
  BarChart3,
  Copyright,
  Image,
  Languages,
  Link2,
  LogIn,
  List,
  Menu,
  MousePointerClick,
  Phone,
  Plus,
  Search,
  Share2,
  SeparatorHorizontal,
  Space,
  Square,
  type LucideIcon,
} from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { blockLabels, paletteAvailability, zones } from './operations'
import type { BlockType, ChromeLayout } from './types'
const blockIcons: Record<BlockType, LucideIcon> = {
  brand: Award,
  logo: Square,
  image: Image,
  navigation: Menu,
  search: Search,
  language_switcher: Languages,
  admin_login: LogIn,
  contact: Phone,
  link: Link2,
  links: List,
  text: AlignLeft,
  button: MousePointerClick,
  social: Share2,
  copyright: Copyright,
  statistics: BarChart3,
  divider: SeparatorHorizontal,
  spacer: Space,
}
function Item({
  type,
  drag,
  add,
  onAdd,
}: {
  type: BlockType
  drag: boolean
  add: boolean
  onAdd: () => void
}) {
  const reason = drag
    ? 'Vùng đang chọn không nhận loại khối này hoặc đã đầy. Hãy chọn vùng khác.'
    : 'Không có vùng hợp lệ: loại hàng không hỗ trợ, khối duy nhất đã có hoặc đã đạt giới hạn.'
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `palette-${type}`,
    data: { kind: 'palette', type },
    disabled: !drag,
  })
  const Icon = blockIcons[type]
  return (
    <div className="flex items-center gap-1">
      <Button
        ref={setNodeRef}
        variant="ghost"
        size="sm"
        disabled={!drag}
        {...attributes}
        {...listeners}
        aria-label={`Kéo ${blockLabels[type]}`}
        title={drag ? `Kéo ${blockLabels[type]} vào một vùng` : reason}
        className="h-8 min-w-0 flex-1 justify-start gap-2 px-2 text-xs font-normal"
        style={{ opacity: isDragging ? 0.4 : 1 }}
      >
        <Icon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
        <span className="truncate">{blockLabels[type]}</span>
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-disabled={!add}
        className="h-7 w-7 shrink-0 aria-disabled:opacity-40"
        title={!add ? reason : `Thêm ${blockLabels[type]} vào vùng đang chọn`}
        onClick={() => {
          if (add) onAdd()
        }}
        aria-label={`Thêm ${blockLabels[type]}${!add ? ` — ${reason}` : ''}`}
      >
        <Plus className="h-4 w-4" />
      </Button>
    </div>
  )
}
export function Palette({
  layout,
  zoneId,
  onAdd,
}: {
  layout: ChromeLayout
  zoneId: string
  onAdd: (type: BlockType) => void
}) {
  const [query, setQuery] = useState('')
  const searchId = useId()
  const normalize = (text: string) =>
    text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
  const types = (Object.keys(blockLabels) as BlockType[]).filter((type) =>
    normalize(blockLabels[type]).includes(normalize(query.trim()))
  )
  const zone = zones(layout).find((entry) => entry.zone.id === zoneId)
  return (
    <section aria-label="Thư viện khối" className="flex flex-col gap-0.5">
      <h2 className="px-2 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Thư viện khối
      </h2>
      <label htmlFor={searchId} className="sr-only">
        Tìm khối Header/Footer
      </label>
      <Input
        id={searchId}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Tìm khối…"
        className="mb-2"
      />
      <p className="mb-3 px-2 text-xs leading-relaxed text-muted-foreground">
        {zone ? `Thêm vào ${zone.name}.` : 'Chọn một vùng trong bố cục để thêm khối.'} Bấm dấu +
        hoặc kéo khối vào vùng.
      </p>
      {!types.length && (
        <p role="status" className="px-2 py-4 text-xs text-muted-foreground">
          Không có khối phù hợp. Thử “liên kết”, “logo” hoặc “văn bản”.
        </p>
      )}
      {types.map((type) => (
        <Item
          key={type}
          type={type}
          {...paletteAvailability(layout, zoneId, type)}
          onAdd={() => onAdd(type)}
        />
      ))}
    </section>
  )
}
