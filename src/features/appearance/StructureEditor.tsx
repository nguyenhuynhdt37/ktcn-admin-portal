import { useRef, useState, type ReactNode } from 'react'
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  pointerWithin,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type KeyboardCoordinateGetter,
} from '@dnd-kit/core'
import {
  SortableContext,
  useSortable,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { Palette } from './Palette'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/components/ui/tabs'
import {
  addBlock,
  addRow,
  addZone,
  blockLabels,
  canAdd,
  canMoveBlock,
  deleteFocus,
  duplicateBlock,
  findBlock,
  moveBlock,
  moveRow,
  removeBlock,
  removeRow,
  removeZone,
  rowLabels,
  zones,
  keyboardNeighbor,
} from './operations'
import type { ChromeBlock, ChromeLayout, ChromeRow, ChromeZone, RowKind } from './types'

export type EditorPanel = 'structure' | 'palette' | 'inspector'
type Change = (next: ChromeLayout, focus?: string | null, announcement?: string) => void
interface Props {
  layout: ChromeLayout
  selection: string | null
  zoneId: string
  onSelect: (id: string) => void
  onChange: Change
  preview: ReactNode
  inspector: ReactNode
  panel: EditorPanel
  onPanelChange: (panel: EditorPanel) => void
}
function Block({
  block,
  layout,
  zone,
  index,
  selection,
  onSelect,
  onChange,
  onPanelChange,
}: { block: ChromeBlock; zone: ChromeZone; index: number } & Pick<
  Props,
  'layout' | 'selection' | 'onSelect' | 'onChange' | 'onPanelChange'
>) {
  const { setNodeRef, attributes, listeners, transform, transition } = useSortable({
    id: block.id,
    data: { kind: 'block' },
  })
  const label = blockLabels[block.type]
  const move = (target: string, position: number) =>
    onChange(
      moveBlock(layout, block.id, target, position),
      block.id,
      `Đã chuyển ${label} đến ${zones(layout).find((z) => z.zone.id === target)?.name}, vị trí ${position + 1}.`
    )
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className="flex min-w-0 flex-col gap-2 rounded-md border bg-background p-2"
    >
      <div className="flex min-w-0 items-center gap-1">
        <Button
          variant="ghost"
          size="sm"
          {...attributes}
          {...listeners}
          aria-label={`Kéo ${label}`}
        >
          <GripVertical />
        </Button>
        <Button
          id={`chrome-${block.id}`}
          variant={selection === block.id ? 'secondary' : 'ghost'}
          size="sm"
          className="min-w-0 flex-1 whitespace-normal"
          onClick={() => onSelect(block.id)}
          aria-pressed={selection === block.id}
        >
          {label}
        </Button>
      </div>
      {selection === block.id && (
        <>
          <div className="flex flex-wrap gap-1">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                onPanelChange('inspector')
                requestAnimationFrame(() =>
                  document
                    .getElementById(`chrome-inspector-${layout.slot}`)
                    ?.focus({ preventScroll: true })
                )
              }}
            >
              Thuộc tính
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!index}
              aria-label={`Đưa ${label} lên`}
              onClick={() => move(zone.id, index - 1)}
            >
              ↑
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={index === zone.blocks.length - 1}
              aria-label={`Đưa ${label} xuống`}
              onClick={() => move(zone.id, index + 1)}
            >
              ↓
            </Button>
            <Button
              variant="outline"
              size="sm"
              aria-label={`Nhân đôi ${label}`}
              disabled={!canAdd(layout, zone.id, block.type)}
              onClick={() => {
                const next = duplicateBlock(layout, block.id)
                const entry = findBlock(next, block.id)
                onChange(next, entry?.zone.blocks[entry.index + 1]?.id, `Đã nhân đôi ${label}.`)
              }}
            >
              Nhân đôi
            </Button>
            <Button
              variant="outline"
              size="sm"
              aria-label={`Xóa ${label}`}
              onClick={() =>
                onChange(
                  removeBlock(layout, block.id),
                  deleteFocus(layout, block.id),
                  `Đã xóa ${label}.`
                )
              }
            >
              Xóa
            </Button>
          </div>
          <label className="text-xs">
            Chuyển đến vùng
            <select
              value={zone.id}
              onChange={(e) => {
                const target = zones(layout).find((z) => z.zone.id === e.target.value)
                if (target) move(target.zone.id, target.zone.blocks.length)
              }}
            >
              {zones(layout).map((item) => (
                <option
                  key={item.zone.id}
                  value={item.zone.id}
                  disabled={
                    item.zone.id !== zone.id && !canMoveBlock(layout, block.id, item.zone.id)
                  }
                >
                  {item.name}
                </option>
              ))}
            </select>
          </label>
        </>
      )}
    </li>
  )
}
function Zone({
  zone,
  row,
  layout,
  selection,
  onSelect,
  onChange,
  valid,
  onPanelChange,
}: { zone: ChromeZone; row: ChromeRow; valid: boolean | null } & Pick<
  Props,
  'layout' | 'selection' | 'onSelect' | 'onChange' | 'onPanelChange'
>) {
  const { setNodeRef, isOver } = useDroppable({ id: zone.id, data: { kind: 'zone' } })
  const index = row.zones.indexOf(zone)
  return (
    <section
      ref={setNodeRef}
      className="flex min-w-0 flex-col gap-2 rounded-md border p-2"
      style={{ outline: isOver && valid ? '2px solid var(--ring)' : undefined }}
      aria-label={`Vùng ${index + 1}`}
    >
      <Button
        id={`chrome-${zone.id}`}
        variant={selection === zone.id ? 'secondary' : 'outline'}
        size="sm"
        onClick={() => onSelect(zone.id)}
      >
        Vùng {index + 1}
        {valid === true ? ' · Có thể thả' : valid === false ? ' · Không thể thả' : ''}
      </Button>
      <SortableContext items={zone.blocks.map((b) => b.id)} strategy={verticalListSortingStrategy}>
        <ol className="flex min-w-0 flex-col gap-2">
          {zone.blocks.map((block, index) => (
            <Block
              key={block.id}
              {...{ block, index, zone, layout, selection, onSelect, onChange, onPanelChange }}
            />
          ))}
        </ol>
      </SortableContext>
      <Button
        id={`chrome-add-${zone.id}`}
        variant="outline"
        size="sm"
        onClick={() => {
          onSelect(zone.id)
          onPanelChange('palette')
          requestAnimationFrame(() =>
            document.getElementById(`chrome-palette-title-${layout.slot}`)?.focus()
          )
        }}
      >
        Thêm khối vào vùng {index + 1}
      </Button>
      {row.kind === 'columns' && (
        <Button
          variant="ghost"
          size="sm"
          disabled={row.zones.length <= 1 || removeZone(layout, zone.id) === layout}
          onClick={() =>
            onChange(
              removeZone(layout, zone.id),
              row.zones[index - 1]?.id ?? row.zones[1]?.id,
              `Đã bỏ vùng ${index + 1}, chuyển các khối sang vùng bên cạnh.`
            )
          }
        >
          Bỏ vùng, giữ các khối
        </Button>
      )}
    </section>
  )
}
function Row({
  row,
  index,
  ...props
}: { row: ChromeRow; index: number; validZone: (id: string) => boolean | null } & Pick<
  Props,
  'layout' | 'selection' | 'onSelect' | 'onChange' | 'onPanelChange'
>) {
  const { setNodeRef, attributes, listeners, transform, transition } = useSortable({
    id: row.id,
    data: { kind: 'row' },
  })
  const { layout, onChange, onSelect } = props
  return (
    <section
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className="flex min-w-0 flex-col gap-3 rounded-md border p-3"
    >
      <div className="flex flex-wrap items-center gap-1">
        <Button
          variant="ghost"
          size="sm"
          {...attributes}
          {...listeners}
          aria-label={`Kéo ${rowLabels[row.kind]}`}
        >
          <GripVertical />
        </Button>
        <Button
          id={`chrome-${row.id}`}
          variant="outline"
          size="sm"
          onClick={() => onSelect(row.id)}
        >
          {rowLabels[row.kind]} {index + 1}
        </Button>
        {[-1, 1].map((delta) => (
          <Button
            key={delta}
            variant="outline"
            size="sm"
            aria-label={`${delta < 0 ? 'Đưa lên' : 'Đưa xuống'} ${rowLabels[row.kind]}`}
            disabled={moveRow(layout, row.id, index + delta) === layout}
            onClick={() =>
              onChange(
                moveRow(layout, row.id, index + delta),
                row.id,
                `Đã chuyển ${rowLabels[row.kind]} đến hàng ${index + delta + 1}.`
              )
            }
          >
            {delta < 0 ? '↑' : '↓'}
          </Button>
        ))}
        <Button
          variant="ghost"
          size="sm"
          onClick={() =>
            onChange(
              removeRow(layout, row.id),
              layout.rows[index + 1]?.id ?? layout.rows[index - 1]?.id ?? `add-row-${layout.slot}`,
              `Đã xóa ${rowLabels[row.kind]} và các khối. Có thể hoàn tác.`
            )
          }
        >
          Xóa hàng
        </Button>
        {row.kind === 'columns' && (
          <Button
            variant="outline"
            size="sm"
            disabled={row.zones.length >= 4}
            onClick={() => {
              const next = addZone(layout, row.id)
              const added = next.rows
                .find((r) => r.id === row.id)
                ?.zones.find((z) => !row.zones.some((old) => old.id === z.id))
              onChange(
                next,
                added?.id,
                `Đã thêm vùng ${row.zones.length + 1} vào ${rowLabels[row.kind]}.`
              )
            }}
          >
            Thêm vùng
          </Button>
        )}
      </div>
      <div className="grid min-w-0 grid-cols-1 gap-2">
        {row.zones.map((zone) => (
          <Zone key={zone.id} {...props} row={row} zone={zone} valid={props.validZone(zone.id)} />
        ))}
      </div>
    </section>
  )
}
export function StructureEditor(props: Props) {
  const { layout, onChange, zoneId } = props
  const [active, setActive] = useState<{
    id: string
    kind: string
    type?: ChromeBlock['type']
  } | null>(null)
  const dragMessage = useRef('')
  const keyboardTarget = useRef<string | null>(null)
  const keyboardCoordinates: KeyboardCoordinateGetter = (event, args) => {
    keyboardTarget.current = null
    if (event.code === 'ArrowUp' || event.code === 'ArrowDown') {
      const target = keyboardNeighbor(
        layout,
        String(args.active),
        args.context.over ? String(args.context.over.id) : null,
        event.code === 'ArrowUp' ? -1 : 1
      )
      const rect = target ? args.context.droppableRects.get(target) : null
      if (target && rect) {
        event.preventDefault()
        keyboardTarget.current = target
        return { x: rect.left, y: rect.top }
      }
    }
    return sortableKeyboardCoordinates(event, args)
  }
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: keyboardCoordinates })
  )
  const label = (id: string) =>
    id.startsWith('palette-')
      ? blockLabels[id.slice(8) as ChromeBlock['type']]
      : findBlock(layout, id)
        ? blockLabels[findBlock(layout, id)!.block.type]
        : rowLabels[layout.rows.find((row) => row.id === id)?.kind ?? 'columns']
  const destination = (id: string) =>
    zones(layout).find((z) => z.zone.id === id || z.zone.blocks.some((b) => b.id === id))?.name ??
    rowLabels[layout.rows.find((r) => r.id === id)?.kind ?? 'columns']
  const validZone = (id: string) =>
    !active || active.kind === 'row'
      ? null
      : active.kind === 'palette'
        ? canAdd(layout, id, active.type!)
        : canMoveBlock(layout, active.id, id)
  const collision: CollisionDetection = (args) => {
    const kind = args.active.data.current?.kind
    const filtered = {
      ...args,
      droppableContainers: args.droppableContainers.filter((c) => {
        if (kind === 'row')
          return (
            c.data.current?.kind === 'row' &&
            (c.id === args.active.id ||
              moveRow(
                layout,
                String(args.active.id),
                layout.rows.findIndex((r) => r.id === c.id)
              ) !== layout)
          )
        const entry = zones(layout).find(
          (z) => z.zone.id === c.id || z.zone.blocks.some((b) => b.id === c.id)
        )
        if (!entry || c.data.current?.kind === 'row') return false
        return kind === 'palette'
          ? canAdd(layout, entry.zone.id, args.active.data.current?.type)
          : canMoveBlock(layout, String(args.active.id), entry.zone.id)
      }),
    }
    if (!args.pointerCoordinates && keyboardTarget.current) {
      const target = filtered.droppableContainers.find(
        (container) => container.id === keyboardTarget.current
      )
      if (target) return [{ id: target.id, data: { droppableContainer: target, value: 0 } }]
    }
    const hits = pointerWithin(filtered)
    return hits.length
      ? [
          hits.find(
            (hit) =>
              filtered.droppableContainers.find((c) => c.id === hit.id)?.data.current?.kind ===
              'block'
          ) ?? hits[0],
        ]
      : closestCenter(filtered)
  }
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collision}
      accessibility={{
        screenReaderInstructions: {
          draggable:
            'Nhấn Space để nhấc, phím mũi tên để di chuyển, Space để thả, Escape để hủy. Có thể dùng các nút lên, xuống hoặc chuyển vùng.',
        },
        announcements: {
          onDragStart: ({ active }) => `Đang kéo ${label(String(active.id))}.`,
          onDragOver: ({ active, over }) =>
            over
              ? `${label(String(active.id))}: có thể thả tại ${destination(String(over.id))}.`
              : 'Không có đích thả hợp lệ.',
          onDragEnd: () => dragMessage.current || 'Bố cục không thay đổi.',
          onDragCancel: () => 'Đã hủy kéo. Bố cục được giữ nguyên.',
        },
      }}
      onDragStart={(e) => {
        dragMessage.current = ''
        keyboardTarget.current = e.activatorEvent.type === 'keydown' ? String(e.active.id) : null
        if (e.active.data.current?.kind === 'palette') props.onPanelChange('structure')
        setActive({
          id: String(e.active.id),
          kind: e.active.data.current?.kind,
          type: e.active.data.current?.type,
        })
      }}
      onDragCancel={() => {
        if (active?.kind === 'palette') props.onPanelChange('palette')
        setActive(null)
      }}
      onDragEnd={(e) => {
        setActive(null)
        if (!e.over) {
          dragMessage.current = 'Đã hủy di chuyển, bố cục không thay đổi.'
          return
        }
        const id = String(e.active.id),
          target = String(e.over.id)
        if (e.active.data.current?.kind === 'row') {
          const next = moveRow(
            layout,
            id,
            layout.rows.findIndex((r) => r.id === target)
          )
          dragMessage.current =
            next === layout
              ? 'Hàng đã ở vị trí này. Bố cục không thay đổi.'
              : `Đã chuyển ${label(id)} đến ${destination(target)}.`
          onChange(next, id, dragMessage.current)
          return
        }
        const entry = zones(layout).find(
          (z) => z.zone.id === target || z.zone.blocks.some((b) => b.id === target)
        )
        if (!entry) {
          dragMessage.current = 'Đích thả không hợp lệ. Bố cục không thay đổi.'
          return
        }
        const index = entry.zone.blocks.findIndex((b) => b.id === target)
        const next =
          e.active.data.current?.kind === 'palette'
            ? addBlock(
                layout,
                entry.zone.id,
                e.active.data.current?.type,
                index < 0 ? undefined : index
              )
            : moveBlock(layout, id, entry.zone.id, index < 0 ? entry.zone.blocks.length : index)
        const added = entry.zone.blocks.map((b) => b.id)
        const focus =
          e.active.data.current?.kind === 'palette'
            ? zones(next)
                .find((z) => z.zone.id === entry.zone.id)
                ?.zone.blocks.find((b) => !added.includes(b.id))?.id
            : id
        dragMessage.current =
          next === layout
            ? 'Không thể thả ở đích này hoặc đã ở đúng vị trí. Bố cục không thay đổi.'
            : `Đã di chuyển ${label(id)} đến ${entry.name}.`
        onChange(next, focus, dragMessage.current)
      }}
    >
      <Tabs
        value={props.panel}
        onValueChange={(value) => props.onPanelChange(value as EditorPanel)}
        className="chrome-panels"
      >
        <div className="chrome-preview" tabIndex={0} aria-label="Xem trước bố cục">
          {props.preview}
        </div>
        <TabsList className="chrome-panel-tabs">
          <TabsTrigger value="structure">Cấu trúc</TabsTrigger>
          <TabsTrigger value="palette">Thêm khối</TabsTrigger>
          <TabsTrigger value="inspector">Thuộc tính</TabsTrigger>
        </TabsList>
        <TabsContent forceMount value="palette" className="chrome-panel chrome-palette">
          <h2 id={`chrome-palette-title-${layout.slot}`} tabIndex={-1} className="sr-only">
            Chọn loại khối để thêm
          </h2>
          <Palette
            layout={layout}
            zoneId={zoneId}
            onAdd={(type) => {
              const next = addBlock(layout, zoneId, type)
              const old = zones(layout).flatMap((z) => z.zone.blocks.map((b) => b.id))
              const block = zones(next)
                .flatMap((z) => z.zone.blocks)
                .find((b) => !old.includes(b.id))
              onChange(next, block?.id, `Đã thêm ${blockLabels[type]}.`)
            }}
          />
        </TabsContent>
        <TabsContent
          forceMount
          value="structure"
          className="chrome-panel chrome-structure flex flex-col gap-4"
        >
          <h2 className="text-base font-semibold">Cấu trúc bố cục</h2>
          {!layout.rows.length && <p role="status">Bố cục trống. Thêm hàng để bắt đầu.</p>}
          <SortableContext
            items={layout.rows.map((row) => row.id)}
            strategy={verticalListSortingStrategy}
          >
            {layout.rows.map((row, index) => (
              <Row key={row.id} {...props} {...{ row, index, validZone }} />
            ))}
          </SortableContext>
          <label className="text-sm">
            Thêm hàng
            <select
              id={`chrome-add-row-${layout.slot}`}
              value=""
              onChange={(e) => {
                const kind = e.target.value as RowKind
                const next = addRow(layout, kind)
                const added = next.rows.find((row) => !layout.rows.some((old) => old.id === row.id))
                onChange(next, added?.id, `Đã thêm ${rowLabels[kind]}.`)
              }}
            >
              <option value="" disabled>
                Chọn loại hàng…
              </option>
              {(layout.slot === 'header'
                ? ['topbar', 'brandbar', 'navbar']
                : ['columns', 'bottom']
              ).map((kind) => (
                <option
                  key={kind}
                  value={kind}
                  disabled={addRow(layout, kind as RowKind) === layout}
                >
                  {rowLabels[kind]}
                </option>
              ))}
            </select>
          </label>
        </TabsContent>
        <TabsContent
          forceMount
          value="inspector"
          id={`chrome-inspector-${layout.slot}`}
          tabIndex={-1}
          className="chrome-panel chrome-inspector"
          aria-label="Thuộc tính"
        >
          {props.inspector}
        </TabsContent>
      </Tabs>
      <DragOverlay>
        {active ? (
          <div className="rounded-md border bg-card p-3 text-card-foreground">
            {label(active.id)}
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  )
}
