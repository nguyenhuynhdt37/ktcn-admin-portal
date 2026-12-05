import { useRef, useState } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Code2,
  Columns2,
  Copy,
  GripVertical,
  Heading,
  Image as ImageIcon,
  Loader2,
  MessageSquareQuote,
  Minus,
  MousePointerClick,
  Plus,
  Table2,
  Text,
  Trash2,
  Upload,
  Video,
  AlertCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import { httpClient } from '@/services/http/client'
import { getMediaUrl } from '@/features/articles/utils/media'
import { sanitizeRichHtml, validateImageFile } from '@/shared/utils/security'
import { Button } from '@/shared/components/ui/button'
import {
  ARTICLE_BLOCK_LABELS,
  normalizeVideoEmbedUrl,
  type ArticleBlock,
  type ArticleBlockType,
  type BlockAlign,
  type ButtonVariant,
  type CalloutTone,
} from './articleBlocks'

const BLOCK_ICON_MAP: Record<ArticleBlockType, typeof Heading> = {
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

const ALIGN_OPTIONS: { value: BlockAlign; icon: typeof AlignLeft; label: string }[] = [
  { value: 'left', icon: AlignLeft, label: 'Căn trái' },
  { value: 'center', icon: AlignCenter, label: 'Căn giữa' },
  { value: 'right', icon: AlignRight, label: 'Căn phải' },
]

const CALLOUT_TONES: { value: CalloutTone; label: string; dot: string }[] = [
  { value: 'brand', label: 'Đỏ trường', dot: '#860012' },
  { value: 'info', label: 'Thông tin', dot: '#1d4ed8' },
  { value: 'warning', label: 'Cảnh báo', dot: '#d97706' },
  { value: 'success', label: 'Thành công', dot: '#15803d' },
]

const CALLOUT_PREVIEW_STYLES: Record<CalloutTone, { bg: string; border: string; title: string }> = {
  brand: { bg: '#f8eeee', border: '#860012', title: '#860012' },
  info: { bg: '#eff6ff', border: '#1d4ed8', title: '#1e3a8a' },
  warning: { bg: '#fffbeb', border: '#d97706', title: '#92400e' },
  success: { bg: '#f0fdf4', border: '#15803d', title: '#166534' },
}

const BUTTON_VARIANTS: { value: ButtonVariant; label: string }[] = [
  { value: 'primary', label: 'Nền đỏ' },
  { value: 'outline', label: 'Viền đỏ' },
  { value: 'dark', label: 'Nền tối' },
]

interface ArticleBlockCardProps {
  block: ArticleBlock
  index: number
  total: number
  selected: boolean
  disabled: boolean
  onSelect: () => void
  onChange: (next: ArticleBlock) => void
  onMove: (direction: -1 | 1) => void
  onDuplicate: () => void
  onDelete: () => void
  onUploadStateChange?: (busy: boolean) => void
}

function AlignPicker({
  value,
  disabled,
  onChange,
}: {
  value: BlockAlign
  disabled: boolean
  onChange: (align: BlockAlign) => void
}) {
  return (
    <div className="inline-flex rounded border bg-background p-0.5 gap-0.5" role="group" aria-label="Căn lề">
      {ALIGN_OPTIONS.map(({ value: opt, icon: Icon, label }) => (
        <button
          key={opt}
          type="button"
          disabled={disabled}
          aria-label={label}
          aria-pressed={value === opt}
          onClick={() => onChange(opt)}
          className={`rounded p-1 cursor-pointer ${
            value === opt
              ? 'bg-primary text-primary-foreground'
              : 'text-muted-foreground hover:bg-muted'
          }`}
        >
          <Icon className="h-3.5 w-3.5" />
        </button>
      ))}
    </div>
  )
}

export function ArticleBlockCard({
  block,
  index,
  total,
  selected,
  disabled,
  onSelect,
  onChange,
  onMove,
  onDuplicate,
  onDelete,
  onUploadStateChange,
}: ArticleBlockCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: block.id,
    data: { kind: 'article-block' },
    disabled,
  })
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [uploading, setUploading] = useState(false)
  const Icon = BLOCK_ICON_MAP[block.type]

  const handleImageUpload = async (file?: File) => {
    if (!file || block.type !== 'image') return
    const fileError = validateImageFile(file, { maxSizeMb: 10 })
    if (fileError) {
      toast.error(fileError)
      return
    }
    setUploading(true)
    onUploadStateChange?.(true)
    try {
      const formData = new FormData()
      formData.append('file', file, file.name)
      const { data } = await httpClient.post<{ object_key: string }>('/admin/media/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      onChange({
        ...block,
        src: getMediaUrl(data.object_key),
        alt: block.alt || file.name.replace(/\.[^.]+$/, ''),
      })
      toast.success('Đã tải ảnh lên thành công!')
    } catch {
      toast.error('Không thể tải ảnh lên. Vui lòng thử lại.')
    } finally {
      setUploading(false)
      onUploadStateChange?.(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.35 : 1,
      }}
      onClick={onSelect}
      className={`group rounded-lg border bg-background transition-all ${
        selected
          ? 'border-primary ring-2 ring-primary/15 shadow-sm'
          : 'border-border hover:border-primary/40'
      }`}
    >
      {/* Card Toolbar */}
      <div
        className={`flex items-center justify-between gap-2 px-2.5 py-1.5 border-b text-xs rounded-t-lg ${
          selected ? 'bg-primary/5 border-primary/20' : 'bg-muted/30 border-border/70'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            disabled={disabled}
            {...attributes}
            {...listeners}
            aria-label={`Kéo khối ${ARTICLE_BLOCK_LABELS[block.type]}`}
            className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted cursor-grab active:cursor-grabbing touch-none"
          >
            <GripVertical className="h-3.5 w-3.5" />
          </button>
          <Icon className="h-3.5 w-3.5 text-primary shrink-0" />
          <span className="font-semibold text-[11px] truncate">
            {ARTICLE_BLOCK_LABELS[block.type]}
          </span>
          <span className="text-[10px] text-muted-foreground">#{index + 1}</span>
        </div>

        <div className="flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            disabled={disabled || index === 0}
            aria-label="Di chuyển lên"
            title="Di chuyển lên"
            onClick={() => onMove(-1)}
            className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-35 cursor-pointer"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={disabled || index === total - 1}
            aria-label="Di chuyển xuống"
            title="Di chuyển xuống"
            onClick={() => onMove(1)}
            className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-35 cursor-pointer"
          >
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={disabled}
            aria-label="Nhân bản khối"
            title="Nhân bản khối"
            onClick={onDuplicate}
            className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-35 cursor-pointer"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={disabled}
            aria-label="Xóa khối"
            title="Xóa khối"
            onClick={onDelete}
            className="p-1 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 disabled:opacity-35 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Block Body */}
      <div className="p-3 space-y-2.5">
        {block.type === 'heading' && (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded border bg-background p-0.5 gap-0.5">
                {([2, 3, 4] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    disabled={disabled}
                    onClick={() => onChange({ ...block, level: lvl })}
                    className={`rounded px-2 py-0.5 text-[11px] font-semibold cursor-pointer ${
                      block.level === lvl
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:bg-muted'
                    }`}
                  >
                    H{lvl}
                  </button>
                ))}
              </div>
              <AlignPicker
                value={block.align}
                disabled={disabled}
                onChange={(align) => onChange({ ...block, align })}
              />
            </div>
            <input
              type="text"
              disabled={disabled}
              value={block.text}
              onChange={(e) => onChange({ ...block, text: e.target.value })}
              placeholder="Nhập tiêu đề mục..."
              style={{ textAlign: block.align }}
              className={`w-full rounded-md border bg-background px-2.5 py-1.5 font-bold focus:outline-none focus:ring-2 focus:ring-primary/25 ${
                block.level === 2 ? 'text-lg' : block.level === 3 ? 'text-base' : 'text-sm'
              }`}
            />
          </div>
        )}

        {block.type === 'paragraph' && (
          <div className="space-y-2">
            <AlignPicker
              value={block.align}
              disabled={disabled}
              onChange={(align) => onChange({ ...block, align })}
            />
            <textarea
              rows={3}
              disabled={disabled}
              value={block.text}
              onChange={(e) => onChange({ ...block, text: e.target.value })}
              placeholder="Nhập nội dung đoạn văn..."
              style={{ textAlign: block.align }}
              className="w-full rounded-md border bg-background px-2.5 py-2 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-primary/25 resize-y"
            />
          </div>
        )}

        {block.type === 'image' && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => void handleImageUpload(e.target.files?.[0])}
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={disabled || uploading}
                onClick={() => fileInputRef.current?.click()}
                className="h-7 text-xs gap-1.5 cursor-pointer"
              >
                {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                {uploading ? 'Đang tải ảnh…' : 'Tải ảnh từ máy'}
              </Button>
              <AlignPicker
                value={block.align}
                disabled={disabled}
                onChange={(align) => onChange({ ...block, align })}
              />
            </div>

            {block.src ? (
              <div
                className="rounded-md border bg-muted/20 p-2"
                style={{ textAlign: block.align }}
              >
                <img
                  src={block.src}
                  alt={block.alt}
                  className="max-h-56 rounded inline-block object-contain"
                />
              </div>
            ) : (
              <div className="rounded-md border border-dashed bg-muted/20 py-6 text-center text-xs text-muted-foreground">
                Chưa có ảnh. Bấm “Tải ảnh từ máy” hoặc dán URL ảnh bên dưới.
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                disabled={disabled}
                value={block.src}
                onChange={(e) => onChange({ ...block, src: e.target.value })}
                placeholder="URL ảnh (https://... hoặc /api/v1/...)"
                className="w-full rounded-md border bg-background px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-primary/25"
              />
              <input
                type="text"
                disabled={disabled}
                value={block.caption}
                onChange={(e) => onChange({ ...block, caption: e.target.value })}
                placeholder="Chú thích ảnh (tùy chọn)"
                className="w-full rounded-md border bg-background px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-primary/25"
              />
            </div>
            <input
              type="text"
              disabled={disabled}
              value={block.alt}
              onChange={(e) => onChange({ ...block, alt: e.target.value })}
              placeholder="Mô tả ảnh SEO (alt text)"
              className="w-full rounded-md border bg-background px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-primary/25"
            />
          </div>
        )}

        {block.type === 'callout' && (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {CALLOUT_TONES.map((tone) => (
                <button
                  key={tone.value}
                  type="button"
                  disabled={disabled}
                  onClick={() => onChange({ ...block, tone: tone.value })}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium cursor-pointer ${
                    block.tone === tone.value
                      ? 'border-primary bg-primary/10 text-foreground'
                      : 'border-border text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: tone.dot }}
                    aria-hidden="true"
                  />
                  {tone.label}
                </button>
              ))}
            </div>
            <div
              className="rounded-md p-3 space-y-1.5"
              style={{
                backgroundColor: CALLOUT_PREVIEW_STYLES[block.tone].bg,
                borderLeft: `4px solid ${CALLOUT_PREVIEW_STYLES[block.tone].border}`,
              }}
            >
              <input
                type="text"
                disabled={disabled}
                value={block.title}
                onChange={(e) => onChange({ ...block, title: e.target.value })}
                placeholder="Tiêu đề khung nhấn mạnh..."
                style={{ color: CALLOUT_PREVIEW_STYLES[block.tone].title }}
                className="w-full bg-transparent text-sm font-bold focus:outline-none"
              />
              <textarea
                rows={2}
                disabled={disabled}
                value={block.text}
                onChange={(e) => onChange({ ...block, text: e.target.value })}
                placeholder="Nội dung lưu ý..."
                className="w-full bg-transparent text-xs text-slate-800 leading-relaxed focus:outline-none resize-y"
              />
            </div>
          </div>
        )}

        {block.type === 'columns' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-muted-foreground">Số cột: {block.columns.length}</span>
              <div className="inline-flex rounded border bg-background p-0.5 gap-0.5">
                {[2, 3].map((count) => (
                  <button
                    key={count}
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      const nextCols = Array.from({ length: count }, (_, idx) =>
                        block.columns[idx] || {
                          title: `Cột ${idx + 1}`,
                          text: 'Nội dung cột...',
                        }
                      )
                      onChange({ ...block, columns: nextCols })
                    }}
                    className={`rounded px-2 py-0.5 text-[11px] font-semibold cursor-pointer ${
                      block.columns.length === count
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:bg-muted'
                    }`}
                  >
                    {count} cột
                  </button>
                ))}
              </div>
            </div>
            <div
              className={`grid gap-2.5 ${
                block.columns.length === 3 ? 'grid-cols-1 md:grid-cols-3' : 'grid-cols-1 md:grid-cols-2'
              }`}
            >
              {block.columns.map((col, ci) => (
                <div key={ci} className="rounded-md border bg-muted/15 p-2.5 space-y-1.5">
                  <input
                    type="text"
                    disabled={disabled}
                    value={col.title}
                    onChange={(e) =>
                      onChange({
                        ...block,
                        columns: block.columns.map((item, idx) =>
                          idx === ci ? { ...item, title: e.target.value } : item
                        ),
                      })
                    }
                    placeholder={`Tiêu đề cột ${ci + 1}`}
                    className="w-full rounded border bg-background px-2 py-1 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/25"
                  />
                  <textarea
                    rows={3}
                    disabled={disabled}
                    value={col.text}
                    onChange={(e) =>
                      onChange({
                        ...block,
                        columns: block.columns.map((item, idx) =>
                          idx === ci ? { ...item, text: e.target.value } : item
                        ),
                      })
                    }
                    placeholder={`Nội dung cột ${ci + 1}...`}
                    className="w-full rounded border bg-background px-2 py-1 text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-primary/25 resize-y"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {block.type === 'button' && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <AlignPicker
                value={block.align}
                disabled={disabled}
                onChange={(align) => onChange({ ...block, align })}
              />
              <div className="inline-flex rounded border bg-background p-0.5 gap-0.5">
                {BUTTON_VARIANTS.map((variant) => (
                  <button
                    key={variant.value}
                    type="button"
                    disabled={disabled}
                    onClick={() => onChange({ ...block, variant: variant.value })}
                    className={`rounded px-2 py-0.5 text-[11px] font-medium cursor-pointer ${
                      block.variant === variant.value
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:bg-muted'
                    }`}
                  >
                    {variant.label}
                  </button>
                ))}
              </div>
              <label className="inline-flex items-center gap-1.5 text-[11px] cursor-pointer">
                <input
                  type="checkbox"
                  disabled={disabled}
                  checked={block.openInNewTab}
                  onChange={(e) => onChange({ ...block, openInNewTab: e.target.checked })}
                />
                Tab mới
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                disabled={disabled}
                value={block.label}
                onChange={(e) => onChange({ ...block, label: e.target.value })}
                placeholder="Nhãn nút bấm..."
                className="w-full rounded-md border bg-background px-2.5 py-1.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary/25"
              />
              <input
                type="text"
                disabled={disabled}
                value={block.href}
                onChange={(e) => onChange({ ...block, href: e.target.value })}
                placeholder="Liên kết (/tu-van-tuyen-sinh hoặc https://...)"
                className="w-full rounded-md border bg-background px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-primary/25"
              />
            </div>
            <div className="rounded bg-muted/20 p-2.5" style={{ textAlign: block.align }}>
              <span
                className="inline-block rounded-md px-4 py-2 text-xs font-semibold"
                style={
                  block.variant === 'outline'
                    ? { border: '2px solid #860012', color: '#860012', backgroundColor: 'transparent' }
                    : block.variant === 'dark'
                      ? { backgroundColor: '#1e293b', color: '#ffffff' }
                      : { backgroundColor: '#860012', color: '#ffffff' }
                }
              >
                {block.label || 'Tìm hiểu thêm'}
              </span>
            </div>
          </div>
        )}

        {block.type === 'quote' && (
          <div className="rounded-r-md border-l-4 border-[#860012] bg-slate-50 dark:bg-slate-900/40 p-3 space-y-2">
            <textarea
              rows={2}
              disabled={disabled}
              value={block.text}
              onChange={(e) => onChange({ ...block, text: e.target.value })}
              placeholder="Nhập nội dung trích dẫn..."
              className="w-full bg-transparent text-sm italic leading-relaxed focus:outline-none resize-y"
            />
            <input
              type="text"
              disabled={disabled}
              value={block.author}
              onChange={(e) => onChange({ ...block, author: e.target.value })}
              placeholder="Tác giả / nguồn trích dẫn (tùy chọn)"
              className="w-full rounded border bg-background px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-primary/25"
            />
          </div>
        )}

        {block.type === 'table' && (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={disabled}
                onClick={() =>
                  onChange({
                    ...block,
                    rows: [...block.rows, block.headers.map(() => '')],
                  })
                }
                className="h-7 text-[11px] gap-1 cursor-pointer"
              >
                <Plus className="h-3 w-3" />
                Thêm hàng
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={disabled || block.headers.length >= 8}
                onClick={() =>
                  onChange({
                    ...block,
                    headers: [...block.headers, `Cột ${block.headers.length + 1}`],
                    rows: block.rows.map((r) => [...r, '']),
                  })
                }
                className="h-7 text-[11px] gap-1 cursor-pointer"
              >
                <Plus className="h-3 w-3" />
                Thêm cột
              </Button>
              {block.headers.length > 1 && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={disabled}
                  onClick={() =>
                    onChange({
                      ...block,
                      headers: block.headers.slice(0, -1),
                      rows: block.rows.map((r) => r.slice(0, -1)),
                    })
                  }
                  className="h-7 text-[11px] text-muted-foreground cursor-pointer"
                >
                  Xóa cột cuối
                </Button>
              )}
            </div>
            <div className="overflow-x-auto rounded border">
              <table className="w-full text-xs border-collapse">
                <thead className="bg-muted/50">
                  <tr>
                    {block.headers.map((header, hi) => (
                      <th key={hi} className="border-b border-r last:border-r-0 p-1">
                        <input
                          type="text"
                          disabled={disabled}
                          value={header}
                          onChange={(e) =>
                            onChange({
                              ...block,
                              headers: block.headers.map((h, i) => (i === hi ? e.target.value : h)),
                            })
                          }
                          className="w-full bg-transparent px-1.5 py-1 font-semibold focus:outline-none focus:bg-background rounded"
                        />
                      </th>
                    ))}
                    <th className="w-8 border-b p-1" />
                  </tr>
                </thead>
                <tbody>
                  {block.rows.map((row, ri) => (
                    <tr key={ri} className="border-b last:border-b-0">
                      {block.headers.map((_, ci) => (
                        <td key={ci} className="border-r last:border-r-0 p-1">
                          <input
                            type="text"
                            disabled={disabled}
                            value={row[ci] ?? ''}
                            onChange={(e) =>
                              onChange({
                                ...block,
                                rows: block.rows.map((r, rIdx) =>
                                  rIdx === ri
                                    ? block.headers.map((__, cIdx) =>
                                        cIdx === ci ? e.target.value : r[cIdx] ?? ''
                                      )
                                    : r
                                ),
                              })
                            }
                            className="w-full bg-transparent px-1.5 py-1 focus:outline-none focus:bg-muted/30 rounded"
                          />
                        </td>
                      ))}
                      <td className="p-1 text-center">
                        {block.rows.length > 1 && (
                          <button
                            type="button"
                            disabled={disabled}
                            aria-label={`Xóa hàng ${ri + 1}`}
                            onClick={() =>
                              onChange({
                                ...block,
                                rows: block.rows.filter((_, rIdx) => rIdx !== ri),
                              })
                            }
                            className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {block.type === 'video' && (
          <div className="space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                disabled={disabled}
                value={block.url}
                onChange={(e) => onChange({ ...block, url: e.target.value })}
                placeholder="Dán link YouTube hoặc Vimeo (vd: https://youtu.be/...)"
                className="w-full rounded-md border bg-background px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-primary/25"
              />
              <input
                type="text"
                disabled={disabled}
                value={block.title}
                onChange={(e) => onChange({ ...block, title: e.target.value })}
                placeholder="Tiêu đề video"
                className="w-full rounded-md border bg-background px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-primary/25"
              />
            </div>
            {(() => {
              const embedUrl = normalizeVideoEmbedUrl(block.url)
              if (!block.url.trim()) {
                return (
                  <p className="text-[11px] text-muted-foreground">
                    Hỗ trợ YouTube (watch, shorts, youtu.be) và Vimeo. Tự động chuyển sang link nhúng an toàn.
                  </p>
                )
              }
              if (!embedUrl) {
                return (
                  <p className="text-[11px] text-amber-700 dark:text-amber-400">
                    Link video chưa đúng định dạng YouTube hoặc Vimeo được hỗ trợ.
                  </p>
                )
              }
              return (
                <div className="rounded-md overflow-hidden border bg-black/5">
                  <iframe
                    src={embedUrl}
                    title={block.title || 'Video preview'}
                    className="w-full aspect-video"
                    loading="lazy"
                    allowFullScreen
                  />
                </div>
              )
            })()}
          </div>
        )}

        {block.type === 'divider' && (
          <div className="py-2">
            <hr className="border-t border-slate-300" />
          </div>
        )}

        {block.type === 'html' && (
          <div className="space-y-2">
            <textarea
              rows={5}
              spellCheck={false}
              disabled={disabled}
              value={block.html}
              onChange={(e) => onChange({ ...block, html: e.target.value })}
              placeholder="<p>Nhập mã HTML tùy chỉnh...</p>"
              className="w-full rounded-md border bg-slate-950 text-slate-100 font-mono text-xs px-2.5 py-2 focus:outline-none focus:ring-2 focus:ring-primary/40 resize-y"
            />
            {block.html.trim() && (
              <div className="rounded-md border bg-white text-slate-800 p-2.5">
                <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground mb-1.5">
                  Xem trước an toàn
                </div>
                <div
                  className="ck-content text-sm"
                  dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(block.html) }}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
