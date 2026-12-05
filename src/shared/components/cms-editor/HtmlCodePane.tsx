import { useRef, useState } from 'react'
import {
  AlertTriangle,
  Code2,
  ImagePlus,
  Loader2,
  Paperclip,
  Sparkles,
  Wand2,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/shared/components/ui/button'
import { httpClient } from '@/services/http/client'
import { getMediaUrl } from '@/features/articles/utils/media'
import { validateImageFile } from '@/shared/utils/security'
import {
  ARTICLE_HTML_SNIPPETS,
  detectUnsafeHtmlWarnings,
  formatHtml,
  insertTextAtSelection,
  type HtmlShortcodeItem,
  type HtmlSnippet,
} from './htmlUtils'

interface HtmlCodePaneProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  minHeight?: number
  maxHeight?: number
  snippets?: HtmlSnippet[]
  shortcodes?: HtmlShortcodeItem[]
  onUploadStateChange?: (busy: boolean) => void
  ariaLabel?: string
}

export function HtmlCodePane({
  value,
  onChange,
  placeholder = 'Nhập mã HTML tại đây...',
  disabled = false,
  minHeight = 300,
  maxHeight = 600,
  snippets = ARTICLE_HTML_SNIPPETS,
  shortcodes = [],
  onUploadStateChange,
  ariaLabel = 'Trình soạn mã HTML',
}: HtmlCodePaneProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)

  const warnings = detectUnsafeHtmlWarnings(value)
  const lineCount = value ? value.split('\n').length : 1

  const insertSnippet = (snippet: string) => {
    if (disabled) return
    const el = textareaRef.current
    const start = el ? el.selectionStart : value.length
    const end = el ? el.selectionEnd : value.length
    const result = insertTextAtSelection(value, start, end, snippet)
    onChange(result.value)
    requestAnimationFrame(() => {
      if (!textareaRef.current) return
      textareaRef.current.focus()
      textareaRef.current.setSelectionRange(result.cursor, result.cursor)
    })
  }

  const handleFormat = () => {
    if (disabled || !value.trim()) return
    onChange(formatHtml(value))
    toast.success('Đã định dạng mã HTML gọn gàng')
  }

  const uploadAndInsert = async (file: File, kind: 'image' | 'file') => {
    if (kind === 'image') {
      const error = validateImageFile(file, { maxSizeMb: 10 })
      if (error) {
        toast.error(error)
        return
      }
    } else if (file.size > 25 * 1024 * 1024) {
      toast.error('Dung lượng tập tin không được vượt quá 25MB.')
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
      const fullUrl = getMediaUrl(data.object_key)
      const safeName = file.name.replace(/["<>]/g, '')
      const html =
        kind === 'image'
          ? `<img src="${fullUrl}" alt="${safeName}" style="max-width: 100%; height: auto;" />\n`
          : `<a href="${fullUrl}" target="_blank" rel="noopener noreferrer">${safeName}</a>`
      insertSnippet(html)
      toast.success(kind === 'image' ? 'Đã chèn hình ảnh vào mã HTML' : 'Đã chèn liên kết tệp vào mã HTML')
    } catch (error) {
      console.error('HTML editor upload failed:', error)
      toast.error('Tải tập tin lên thất bại!')
    } finally {
      setUploading(false)
      onUploadStateChange?.(false)
    }
  }

  return (
    <div className="flex flex-col bg-background">
      {/* Quick HTML Snippet & Upload Toolbar */}
      <div className="flex flex-wrap items-center gap-1.5 border-b bg-muted/30 px-2.5 py-2">
        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          disabled={disabled || uploading}
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void uploadAndInsert(file, 'image')
            e.target.value = ''
          }}
        />
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
          className="hidden"
          disabled={disabled || uploading}
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void uploadAndInsert(file, 'file')
            e.target.value = ''
          }}
        />

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || uploading}
          onClick={() => imageInputRef.current?.click()}
          className="h-7 px-2 text-[11px] gap-1 cursor-pointer bg-background"
          title="Tải ảnh lên và chèn thẻ <img>"
        >
          {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ImagePlus className="h-3.5 w-3.5" />}
          <span>Chèn ảnh</span>
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || uploading}
          onClick={() => fileInputRef.current?.click()}
          className="h-7 px-2 text-[11px] gap-1 cursor-pointer bg-background"
          title="Tải tệp tài liệu lên và chèn thẻ <a>"
        >
          <Paperclip className="h-3.5 w-3.5" />
          <span>Chèn tệp</span>
        </Button>

        <div className="h-4 w-px bg-border mx-0.5 hidden sm:block" aria-hidden="true" />

        {snippets.map((snippet) => (
          <Button
            key={snippet.id}
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled}
            onClick={() => insertSnippet(snippet.html)}
            title={snippet.description || snippet.label}
            className="h-7 px-2 text-[11px] text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <Code2 className="h-3 w-3 mr-1 opacity-70" />
            {snippet.label}
          </Button>
        ))}

        <div className="ml-auto flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled || !value.trim()}
            onClick={handleFormat}
            className="h-7 px-2 text-[11px] gap-1 cursor-pointer bg-background"
            title="Tự động căn lề mã HTML"
          >
            <Wand2 className="h-3 w-3" />
            <span>Định dạng</span>
          </Button>
        </div>
      </div>

      {/* Dynamic Shortcodes Ribbon (WordPress-style tokens for Header/Footer) */}
      {shortcodes.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 border-b bg-primary/[0.03] px-2.5 py-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary mr-1">
            <Sparkles className="h-3 w-3" />
            Biến động:
          </span>
          {shortcodes.map((item) => (
            <button
              key={item.token}
              type="button"
              disabled={disabled}
              onClick={() => insertSnippet(item.token)}
              title={`Chèn ${item.token} (${item.label})`}
              className="inline-flex items-center gap-1 rounded border border-primary/20 bg-background px-2 py-0.5 text-[11px] text-foreground hover:border-primary hover:bg-primary/5 transition-colors cursor-pointer disabled:opacity-50"
            >
              <code className="font-mono text-[10px] text-primary font-semibold">{item.token}</code>
              <span className="text-muted-foreground">· {item.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Security Sanitization Warning */}
      {warnings.length > 0 && (
        <div
          role="alert"
          className="flex items-start gap-2 border-b bg-amber-50 dark:bg-amber-950/30 px-3 py-2 text-xs text-amber-800 dark:text-amber-300"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <ul className="space-y-0.5 list-disc pl-4">
            {warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Monospace HTML Source Textarea */}
      <textarea
        ref={textareaRef}
        aria-label={ariaLabel}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        spellCheck={false}
        style={{ minHeight, maxHeight }}
        className="w-full resize-y bg-slate-950/[0.02] dark:bg-slate-950/60 p-3 font-mono text-[12.5px] leading-6 text-foreground focus:outline-none overflow-y-auto"
      />

      {/* Status Bar */}
      <div className="flex items-center justify-between border-t bg-muted/20 px-3 py-1.5 text-[11px] text-muted-foreground">
        <span>Hỗ trợ HTML chuẩn & inline style an toàn (tự động lọc mã độc XSS)</span>
        <span className="font-mono">
          {lineCount} dòng · {value.length.toLocaleString('vi-VN')} ký tự
        </span>
      </div>
    </div>
  )
}
