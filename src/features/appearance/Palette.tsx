import { useDraggable } from '@dnd-kit/core'
import { Button } from '@/shared/components/ui/button'
import { blockLabels, paletteAvailability } from './operations'
import type { BlockType, ChromeLayout } from './types'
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
  return (
    <div className="flex items-center gap-1">
      <Button
        ref={setNodeRef}
        variant="outline"
        size="sm"
        disabled={!drag}
        {...attributes}
        {...listeners}
        aria-label={`Kéo ${blockLabels[type]}`}
        className="h-auto min-w-0 flex-1 whitespace-normal py-2 text-left"
        style={{ opacity: isDragging ? 0.4 : 1 }}
      >
        {blockLabels[type]}
      </Button>
      <Button
        variant="outline"
        size="sm"
        aria-disabled={!add}
        className="aria-disabled:opacity-50"
        title={!add ? reason : `Thêm ${blockLabels[type]} vào vùng đang chọn`}
        onClick={() => {
          if (add) onAdd()
        }}
        aria-label={`Thêm ${blockLabels[type]}${!add ? ` — ${reason}` : ''}`}
      >
        +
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
  return (
    <section aria-label="Thư viện khối" className="flex flex-col gap-2">
      <h2 className="text-base font-semibold">Thư viện khối</h2>
      <p className="text-xs text-muted-foreground">
        Dấu + thêm vào vùng đang chọn. Nút mờ nghĩa là vùng không nhận loại khối này hoặc đã đạt
        giới hạn; có thể kéo đến vùng khác hợp lệ.
      </p>
      {(Object.keys(blockLabels) as BlockType[]).map((type) => (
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
