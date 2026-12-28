import { useEffect, useMemo, useRef, useState } from 'react'
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import type { DragEndEvent } from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import {
  AlertCircle,
  Code2,
  Columns2,
  GripVertical,
  Heading,
  Image as ImageIcon,
  MessageSquareQuote,
  Minus,
  MousePointerClick,
  Plus,
  Search,
  Table2,
  Text,
  Video,
} from 'lucide-react'
import {
  ARTICLE_BLOCK_LABELS,
  ARTICLE_BLOCK_PALETTE,
  createArticleBlock,
  duplicateArticleBlock,
  parseHtmlToArticleBlocks,
  serializeArticleBlocksToHtml,
  type ArticleBlock,
  type ArticleBlockType,
  type ArticlePaletteItem,
} from './articleBlocks'
import { ArticleBlockCard } from './ArticleBlockCard'

const PALETTE_ICONS: Record<ArticleBlockType, typeof Heading> = {
  heading: Heading,
  paragraph: Text,
  image: ImageIcon,
  callout: AlertCircle,
  columns: Columns2,
  button: MousePointerClick,
  quote: MessageSquareQuote,
  table: Table2,
  video: Video,
  divider: Minus,
  html: Code2,
}

const PALETTE_GROUP_LABELS: Record<ArticlePaletteItem['group'], string> = {
  text: 'Văn bản & Nhấn mạnh',
  layout: 'Bố cục & Tương tác',
  media: 'Hình ảnh, Video & HTML',
}

function ArticlePaletteCard({
  item,
  disabled,
  onAdd,
}: {
  item: ArticlePaletteItem
  disabled: boolean
  onAdd: (type: ArticleBlockType) => void
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `article-palette-${item.type}`,
    data: { kind: 'article-palette', type: item.type },
    disabled,
  })
  const Icon = PALETTE_ICONS[item.type]

  return (
    <div
      ref={setNodeRef}
      title={item.description}
      className={`flex items-stretch rounded-md border bg-background transition-all ${
        isDragging ? 'opacity-45 border-dashed' : 'hover:border-primary/60 hover:shadow-xs'
      }`}
    >
      <button
        type="button"
        disabled={disabled}
        {...attributes}
        {...listeners}
        aria-label={`Kéo khối ${item.label} vào bài viết`}
        className="w-6 shrink-0 flex items-center justify-center border-r text-muted-foreground hover:text-foreground cursor-grab active:cursor-grabbing touch-none"
      >
        <GripVertical className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={() => onAdd(item.type)}
        aria-label={`Thêm khối ${item.label}`}
        className="flex-1 min-w-0 flex items-center gap-2 px-2 py-1.5 text-left cursor-pointer"
      >
        <span className="h-6 w-6 rounded bg-muted flex items-center justify-center shrink-0 text-foreground">
          <Icon className="h-3.5 w-3.5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[11px] font-semibold leading-tight truncate">
            {item.label}
          </span>
          <span className="block text-[10px] text-muted-foreground truncate">
            {item.description}
          </span>
        </span>
        <Plus className="h-3 w-3 text-muted-foreground shrink-0" />
      </button>
    </div>
  )
}

interface ArticleBlockBuilderProps {
  value: string
  onChange: (html: string) => void
  disabled?: boolean
  minHeight?: number
  onUploadStateChange?: (busy: boolean) => void
}

export function ArticleBlockBuilder({
  value,
  onChange,
  disabled = false,
  minHeight = 360,
  onUploadStateChange,
}: ArticleBlockBuilderProps) {
  const [blocks, setBlocks] = useState<ArticleBlock[]>(() => parseHtmlToArticleBlocks(value))
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [activeDragLabel, setActiveDragLabel] = useState<string | null>(null)
  const lastEmittedRef = useRef<string>(value || '')

  // Sync when article HTML is updated externally (e.g. AI Rewrite, Translate, or switching tabs)
  useEffect(() => {
    const incoming = value || ''
    if (incoming !== lastEmittedRef.current) {
      lastEmittedRef.current = incoming
      setBlocks(parseHtmlToArticleBlocks(incoming))
      setSelectedId(null)
    }
  }, [value])

  const commitBlocks = (next: ArticleBlock[]) => {
    setBlocks(next)
    const serialized = serializeArticleBlocksToHtml(next)
    lastEmittedRef.current = serialized
    onChange(serialized)
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const { setNodeRef: setDropCanvasRef, isOver: isCanvasOver } = useDroppable({
    id: 'article-blocks-canvas',
    data: { kind: 'article-canvas' },
  })

  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const order: ArticlePaletteItem['group'][] = ['text', 'layout', 'media']
    return order
      .map((group) => ({
        group,
        title: PALETTE_GROUP_LABELS[group],
        items: ARTICLE_BLOCK_PALETTE.filter(
          (item) =>
            item.group === group &&
            (!q ||
              item.label.toLowerCase().includes(q) ||
              item.description.toLowerCase().includes(q) ||
              item.type.includes(q))
        ),
      }))
      .filter((entry) => entry.items.length > 0)
  }, [searchQuery])

  const insertBlock = (type: ArticleBlockType, index?: number) => {
    const created = createArticleBlock(type)
    const next = [...blocks]
    const targetIdx =
      index !== undefined
        ? Math.max(0, Math.min(index, next.length))
        : selectedId
          ? (() => {
              const found = next.findIndex((b) => b.id === selectedId)
              return found >= 0 ? found + 1 : next.length
            })()
          : next.length
    next.splice(targetIdx, 0, created)
    commitBlocks(next)
    setSelectedId(created.id)
  }

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveDragLabel(null)
    if (!over) return

    if (active.data.current?.kind === 'article-palette') {
      const type = active.data.current.type as ArticleBlockType
      if (over.id === 'article-blocks-canvas') {
        insertBlock(type, blocks.length)
      } else {
        const overIndex = blocks.findIndex((b) => b.id === String(over.id))
        insertBlock(type, overIndex >= 0 ? overIndex : blocks.length)
      }
      return
    }

    if (active.id === over.id) return
    const oldIndex = blocks.findIndex((b) => b.id === String(active.id))
    const newIndex = blocks.findIndex((b) => b.id === String(over.id))
    if (oldIndex >= 0 && newIndex >= 0) {
      commitBlocks(arrayMove(blocks, oldIndex, newIndex))
    }
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={({ active }) => {
        if (active.data.current?.kind === 'article-palette') {
          const type = active.data.current.type as ArticleBlockType
          setActiveDragLabel(ARTICLE_BLOCK_LABELS[type])
        } else {
          const found = blocks.find((b) => b.id === String(active.id))
          setActiveDragLabel(found ? ARTICLE_BLOCK_LABELS[found.type] : 'Di chuyển khối')
        }
      }}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveDragLabel(null)}
    >
      <div
        className="grid grid-cols-1 lg:grid-cols-[236px_minmax(0,1fr)] divide-y lg:divide-y-0 lg:divide-x bg-background"
        style={{ minHeight }}
      >
        {/* Left Draggable Block Palette */}
        <aside
          className="p-3 space-y-3 bg-muted/15 max-h-[620px] overflow-y-auto"
          aria-label="Thư viện khối bài viết"
        >
          <div className="space-y-1.5">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-foreground">
              Khối nội dung
            </h4>
            <p className="text-[11px] text-muted-foreground leading-snug">
              Kéo thả vào vùng soạn thảo hoặc bấm để chèn ngay.
            </p>
            <div className="flex items-center gap-1.5 rounded-md border bg-background px-2 py-1 text-muted-foreground">
              <Search className="h-3.5 w-3.5 shrink-0" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm khối..."
                aria-label="Tìm khối nội dung"
                className="w-full min-w-0 bg-transparent text-xs text-foreground focus:outline-none"
              />
            </div>
          </div>

          {filteredGroups.map((group) => (
            <div key={group.group} className="space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                {group.title}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-1.5">
                {group.items.map((item) => (
                  <ArticlePaletteCard
                    key={item.type}
                    item={item}
                    disabled={disabled}
                    onAdd={(type) => insertBlock(type)}
                  />
                ))}
              </div>
            </div>
          ))}
        </aside>

        {/* Right Sortable Article Canvas */}
        <div
          ref={setDropCanvasRef}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedId(null)
          }}
          className={`p-4 space-y-3 max-h-[620px] overflow-y-auto transition-colors ${
            isCanvasOver ? 'bg-primary/5' : 'bg-slate-50/60 dark:bg-slate-900/20'
          }`}
        >
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span className="font-semibold uppercase tracking-wide">
              Bố cục bài viết ({blocks.length} khối)
            </span>
            <span>Tự động đồng bộ sang HTML & chế độ Trực quan</span>
          </div>

          {blocks.length === 0 ? (
            <div className="rounded-lg border-2 border-dashed border-border bg-background/80 px-6 py-12 text-center space-y-3">
              <p className="text-sm font-semibold text-foreground">
                Kéo component từ cột trái thả vào đây để bắt đầu bài viết
              </p>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Mỗi khối được lưu thành mã HTML sạch có đánh dấu cấu trúc, giúp lần sau mở bài viết lên vẫn tiếp tục kéo thả bình thường.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                {(['heading', 'paragraph', 'image', 'callout', 'columns'] as ArticleBlockType[]).map(
                  (type) => (
                    <button
                      key={type}
                      type="button"
                      disabled={disabled}
                      onClick={() => insertBlock(type)}
                      className="inline-flex items-center gap-1 rounded-md border bg-background px-2.5 py-1 text-xs font-medium hover:border-primary hover:text-primary cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                      {ARTICLE_BLOCK_LABELS[type]}
                    </button>
                  )
                )}
              </div>
            </div>
          ) : (
            <SortableContext
              items={blocks.map((block) => block.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-2.5">
                {blocks.map((block, idx) => (
                  <ArticleBlockCard
                    key={block.id}
                    block={block}
                    index={idx}
                    total={blocks.length}
                    selected={selectedId === block.id}
                    disabled={disabled}
                    onSelect={() => setSelectedId(block.id)}
                    onChange={(updated) =>
                      commitBlocks(blocks.map((b) => (b.id === block.id ? updated : b)))
                    }
                    onMove={(dir) => {
                      const target = idx + dir
                      if (target < 0 || target >= blocks.length) return
                      commitBlocks(arrayMove(blocks, idx, target))
                    }}
                    onDuplicate={() => {
                      const copy = duplicateArticleBlock(block)
                      const next = [...blocks]
                      next.splice(idx + 1, 0, copy)
                      commitBlocks(next)
                      setSelectedId(copy.id)
                    }}
                    onDelete={() => {
                      commitBlocks(blocks.filter((b) => b.id !== block.id))
                      if (selectedId === block.id) setSelectedId(null)
                    }}
                    onUploadStateChange={onUploadStateChange}
                  />
                ))}
              </div>
            </SortableContext>
          )}
        </div>
      </div>

      <DragOverlay>
        {activeDragLabel && (
          <div className="rounded-md border-2 border-primary bg-background px-3 py-2 text-xs font-semibold shadow-lg">
            {activeDragLabel}
          </div>
        )}
      </DragOverlay>
    </DndContext>
  )
}
