import { useRef, useEffect, useState, memo } from 'react'
import { Editor } from '@tinymce/tinymce-react'
import { Code2, Columns2, Eye, LayoutGrid, Monitor, Smartphone } from 'lucide-react'
import { toast } from 'sonner'
import { httpClient } from '@/services/http/client'
import { getMediaUrl } from '@/features/articles/utils/media'
import { UnavailableImagesNotice } from './cms-editor/UnavailableImagesNotice'
import { sanitizeRichHtml, validateAttachmentFile, validateImageFile } from '@/shared/utils/security'
import { ArticleBlockBuilder } from './cms-editor/ArticleBlockBuilder'
import { HtmlCodePane } from './cms-editor/HtmlCodePane'
import type { HtmlShortcodeItem, HtmlSnippet } from './cms-editor/htmlUtils'

const TINYMCE_SCRIPT_SRC = 'https://cdnjs.cloudflare.com/ajax/libs/tinymce/7.1.1/tinymce.min.js'
const TINYMCE_SCRIPT_SRI = 'sha384-NTTCdghHbVcvXVpSNFHK+xc2hj/fkzHEL8Tea31kCQpGtbSMa2A/JWptV2akdED/'

let tinymceScriptPromise: Promise<void> | null = null

function ensureTinyMceLoaded(): Promise<void> {
  if (typeof window !== 'undefined' && 'tinymce' in window && (window as { tinymce?: unknown }).tinymce) {
    return Promise.resolve()
  }
  if (tinymceScriptPromise) {
    return tinymceScriptPromise
  }
  tinymceScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${TINYMCE_SCRIPT_SRC}"]`)
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener('error', () => reject(new Error('Failed to load TinyMCE')), { once: true })
      return
    }
    const script = document.createElement('script')
    script.src = TINYMCE_SCRIPT_SRC
    script.integrity = TINYMCE_SCRIPT_SRI
    script.crossOrigin = 'anonymous'
    script.referrerPolicy = 'origin'
    script.onload = () => resolve()
    script.onerror = () => {
      tinymceScriptPromise = null
      reject(new Error('Failed to load TinyMCE'))
    }
    document.head.appendChild(script)
  })
  return tinymceScriptPromise
}

interface TinyMceEditorInstance {
  mode: {
    get: () => string
    set: (mode: string) => void
  }
}

export type CmsEditorMode = 'visual' | 'blocks' | 'html' | 'split'

export interface CmsEditorProps {
  /** Nội dung HTML */
  value?: string
  onChange?: (value: string) => void
  placeholder?: string
  disabled?: boolean
  /** Chiều cao tối thiểu vùng soạn thảo (px). Mặc định 250 */
  minHeight?: number
  /** Chiều cao tối đa vùng soạn thảo (px), vượt sẽ cuộn. Mặc định 600 */
  maxHeight?: number
  /** Chế độ mặc định giống WordPress: Trực quan / Kéo thả khối / Mã HTML / Chia đôi */
  defaultMode?: CmsEditorMode
  /** Bật chế độ kéo thả khối bài viết kiểu Gutenberg */
  enableBlockBuilder?: boolean
  /** Các đoạn mẫu HTML chèn nhanh trong chế độ Mã HTML */
  snippets?: HtmlSnippet[]
  /** Các biến động dạng {{token}} cho Header / Footer động */
  shortcodes?: HtmlShortcodeItem[]
  /** Hàm biến đổi HTML trước khi xem trước trực tiếp (mặc định sanitizeRichHtml) */
  renderPreview?: (html: string) => string
  /** Class bọc vùng xem trước */
  previewClassName?: string
  /** Callback báo trạng thái đang tải ảnh/tệp */
  onUploadStateChange?: (busy: boolean) => void
  /** Nhãn accessibility cho vùng soạn thảo HTML */
  ariaLabel?: string
}

export const CmsEditor = memo(function CmsEditor({
  value = '',
  onChange,
  placeholder = 'Nhập nội dung...',
  disabled = false,
  minHeight = 250,
  maxHeight = 600,
  defaultMode = 'visual',
  enableBlockBuilder = false,
  snippets,
  shortcodes,
  renderPreview,
  previewClassName = 'ck-content p-4',
  onUploadStateChange,
  ariaLabel,
}: CmsEditorProps) {
  const editorRef = useRef<TinyMceEditorInstance | null>(null)
  const [mode, setMode] = useState<CmsEditorMode>(defaultMode)
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop')
  const [scriptReady, setScriptReady] = useState(
    () => typeof window !== 'undefined' && Boolean((window as { tinymce?: unknown }).tinymce)
  )

  useEffect(() => {
    if (mode !== 'visual' || scriptReady) return
    let mounted = true
    ensureTinyMceLoaded()
      .then(() => {
        if (mounted) setScriptReady(true)
      })
      .catch((err) => {
        console.error('TinyMCE SRI load error:', err)
      })
    return () => {
      mounted = false
    }
  }, [mode, scriptReady])

  const handleEditorChange = (content: string) => {
    onChange?.(content)
  }

  // Đồng bộ trạng thái disabled trực tiếp vào editor mode để tránh lỗi kẹt readonly khi F5
  useEffect(() => {
    if (mode === 'visual' && editorRef.current) {
      const targetMode = disabled ? 'readonly' : 'design'
      if (editorRef.current.mode.get() !== targetMode) {
        editorRef.current.mode.set(targetMode)
      }
    }
  }, [disabled, mode])

  const previewHtml = mode === 'split'
    ? (renderPreview ? renderPreview(value || '') : sanitizeRichHtml(value || ''))
    : ''

  return (
    <div className="tinymce-editor-wrapper relative w-full border rounded-lg overflow-hidden bg-background">
      <style>{`
        /* Hide TinyMCE notification and branding */
        .tox-notifications-container,
        .tox-statusbar__branding {
          display: none !important;
        }
        .tox-tinymce {
          border: none !important;
        }
      `}</style>

      {/* WordPress-style Mode Bar: Visual / HTML / Split Preview */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/40 px-2.5 py-1.5">
        <div
          className="inline-flex items-center rounded-md border bg-background p-0.5 gap-0.5"
          role="group"
          aria-label="Chế độ soạn thảo"
        >
          <button
            type="button"
            aria-pressed={mode === 'visual'}
            onClick={() => setMode('visual')}
            className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
              mode === 'visual'
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Trực quan</span>
          </button>
          {enableBlockBuilder && (
            <button
              type="button"
              aria-pressed={mode === 'blocks'}
              onClick={() => setMode('blocks')}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                mode === 'blocks'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Kéo thả khối</span>
            </button>
          )}
          <button
            type="button"
            aria-pressed={mode === 'html'}
            onClick={() => setMode('html')}
            className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
              mode === 'html'
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
            }`}
          >
            <Code2 className="h-3.5 w-3.5" />
            <span>Mã HTML</span>
          </button>
          <button
            type="button"
            aria-pressed={mode === 'split'}
            onClick={() => setMode('split')}
            className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
              mode === 'split'
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
            }`}
          >
            <Columns2 className="h-3.5 w-3.5" />
            <span>Chia đôi</span>
          </button>
        </div>

        {mode === 'split' ? (
          <div className="inline-flex items-center gap-1" role="group" aria-label="Khung xem trước">
            <button
              type="button"
              aria-label="Xem trước Desktop"
              aria-pressed={previewDevice === 'desktop'}
              onClick={() => setPreviewDevice('desktop')}
              className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium cursor-pointer border ${
                previewDevice === 'desktop'
                  ? 'bg-background border-primary/40 text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              <Monitor className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Desktop</span>
            </button>
            <button
              type="button"
              aria-label="Xem trước Mobile"
              aria-pressed={previewDevice === 'mobile'}
              onClick={() => setPreviewDevice('mobile')}
              className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium cursor-pointer border ${
                previewDevice === 'mobile'
                  ? 'bg-background border-primary/40 text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Mobile</span>
            </button>
          </div>
        ) : (
          <span className="text-[11px] text-muted-foreground hidden sm:inline">
            {mode === 'visual'
              ? 'Soạn trực quan hoặc chuyển sang Kéo thả khối / Mã HTML giống WordPress'
              : mode === 'blocks'
                ? 'Kéo thả từng khối nội dung · cấu trúc được lưu ngay trong HTML để lần sau kéo tiếp'
                : 'Soạn thảo HTML trực tiếp · dùng Chia đôi để xem kết quả ngay lập tức'}
          </span>
        )}
      </div>

      <UnavailableImagesNotice html={value || ''} />

      {/* Mode 1: Visual (TinyMCE) */}
      {mode === 'visual' && (
        <>
          {!scriptReady ? (
            <div
              className="flex flex-col items-center justify-center gap-2 text-xs text-muted-foreground p-8"
              style={{ minHeight }}
            >
              <span>Đang tải trình soạn thảo trực quan...</span>
              <button
                type="button"
                onClick={() => setMode('html')}
                className="text-primary underline cursor-pointer font-medium"
              >
                Chuyển sang chế độ Mã HTML ngay
              </button>
            </div>
          ) : (
            <Editor
              tinymceScriptSrc={TINYMCE_SCRIPT_SRC}
              onInit={(_evt, editor) => {
                editorRef.current = editor
                editor.mode.set(disabled ? 'readonly' : 'design')
              }}
              value={value || ''}
              onEditorChange={handleEditorChange}
              init={{
                base_url: 'https://cdnjs.cloudflare.com/ajax/libs/tinymce/7.1.1',
                suffix: '.min',
                // Giữ nguyên đường dẫn: mặc định TinyMCE đổi /images/a.png thành ../../images/a.png
                convert_urls: false,
                resize: false,
                min_height: minHeight,
                max_height: maxHeight,
                menubar: 'file edit view insert format tools table help',
                plugins: [
                  'advlist', 'autolink', 'lists', 'link', 'image', 'charmap', 'preview',
                  'anchor', 'searchreplace', 'visualblocks', 'code', 'fullscreen',
                  'insertdatetime', 'media', 'table', 'help', 'wordcount', 'autoresize',
                ],
                toolbar:
                  'undo redo | blocks | ' +
                  'bold italic underline strikethrough | alignleft aligncenter ' +
                  'alignright alignjustify | bullist numlist outdent indent | ' +
                  'removeformat | image media table link | code fullscreen',
                // Preserve semantic layout tags, data-block-type markers, and inline styles when switching HTML <-> Visual
                extended_valid_elements:
                  '*[data-block-type|style|class|id],header[*],footer[*],nav[*],section[*],article[*],aside[*],main[*],figure[*],figcaption[*],details[*],summary[*],address[*],time[*],mark[*],small[*],blockquote[*],cite[*],div[*],span[*],a[*],img[*],iframe[*],hr[*],table[*]',
                valid_children: '+div[header|footer|nav|section|article|aside|details|summary],+a[div|span|img|h1|h2|h3|h4|p]',
                content_style:
                  'body { font-family:system-ui, -apple-system, sans-serif; font-size:15px; color:#1e293b; line-height: 1.6; } img { max-width: 100% !important; height: auto !important; }',
                placeholder: placeholder || 'Nhập nội dung...',
                branding: false,
                promotion: false,
                images_upload_handler: async (blobInfo) => {
                  const blob = blobInfo.blob()
                  const fileError = validateImageFile(
                    { type: blob.type || 'image/png', size: blob.size, name: blobInfo.filename() },
                    { maxSizeMb: 10 }
                  )
                  if (fileError) {
                    throw fileError
                  }

                  onUploadStateChange?.(true)
                  try {
                    const formData = new FormData()
                    formData.append('file', blob, blobInfo.filename())

                    const { data } = await httpClient.post<{ object_key: string }>('/admin/media/upload', formData, {
                      headers: { 'Content-Type': 'multipart/form-data' },
                    })

                    return getMediaUrl(data.object_key)
                  } catch (error) {
                    console.error('TinyMCE image upload failed:', error)
                    throw 'Tải hình ảnh lên thất bại'
                  } finally {
                    onUploadStateChange?.(false)
                  }
                },
                file_picker_callback: function (cb, _value, meta) {
                  const input = document.createElement('input')
                  input.setAttribute('type', 'file')

                  if (meta.filetype === 'image') {
                    input.setAttribute('accept', 'image/*')
                  } else if (meta.filetype === 'media') {
                    input.setAttribute('accept', 'video/*,audio/*')
                  } else {
                    input.setAttribute('accept', '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx')
                  }

                  input.onchange = async function () {
                    const file = (this as HTMLInputElement).files?.[0]
                    if (!file) return

                    const fileError =
                      meta.filetype === 'image'
                        ? validateImageFile(file, { maxSizeMb: 10 })
                        : validateAttachmentFile(file)
                    if (fileError) {
                      toast.error(fileError)
                      return
                    }

                    onUploadStateChange?.(true)
                    try {
                      const formData = new FormData()
                      formData.append('file', file, file.name)

                      const { data } = await httpClient.post<{ object_key: string }>('/admin/media/upload', formData, {
                        headers: { 'Content-Type': 'multipart/form-data' },
                      })

                      const fullUrl = getMediaUrl(data.object_key)
                      cb(fullUrl, { title: file.name, text: file.name })
                    } catch (error) {
                      console.error('TinyMCE file upload failed:', error)
                      toast.error('Tải tập tin lên thất bại!')
                    } finally {
                      onUploadStateChange?.(false)
                    }
                  }

                  input.click()
                },
              }}
            />
          )}
        </>
      )}

      {/* Mode 1.5: Gutenberg-style Drag-and-Drop Block Builder */}
      {enableBlockBuilder && mode === 'blocks' && (
        <ArticleBlockBuilder
          value={value || ''}
          onChange={handleEditorChange}
          disabled={disabled}
          minHeight={Math.max(360, minHeight)}
          onUploadStateChange={onUploadStateChange}
        />
      )}

      {/* Mode 2: HTML Source Only */}
      {mode === 'html' && (
        <HtmlCodePane
          value={value || ''}
          onChange={handleEditorChange}
          placeholder={placeholder}
          disabled={disabled}
          minHeight={minHeight}
          maxHeight={maxHeight}
          snippets={snippets}
          shortcodes={shortcodes}
          onUploadStateChange={onUploadStateChange}
          ariaLabel={ariaLabel}
        />
      )}

      {/* Mode 3: Split View (HTML Source + Live Sanitized Preview) */}
      {mode === 'split' && (
        <div className="grid grid-cols-1 xl:grid-cols-2 divide-y xl:divide-y-0 xl:divide-x">
          <div className="min-w-0">
            <HtmlCodePane
              value={value || ''}
              onChange={handleEditorChange}
              placeholder={placeholder}
              disabled={disabled}
              minHeight={minHeight}
              maxHeight={maxHeight}
              snippets={snippets}
              shortcodes={shortcodes}
              onUploadStateChange={onUploadStateChange}
              ariaLabel={ariaLabel}
            />
          </div>
          <div className="min-w-0 flex flex-col bg-slate-50/70 dark:bg-slate-900/40">
            <div className="flex items-center justify-between border-b bg-muted/30 px-3 py-2 text-[11px] font-semibold text-muted-foreground">
              <span>XEM TRƯỚC TRỰC TIẾP ({previewDevice === 'mobile' ? '390px' : 'Toàn chiều rộng'})</span>
              <span className="font-normal">Liên kết bị vô hiệu hóa khi xem trước</span>
            </div>
            <div
              className="flex-1 overflow-auto p-3"
              style={{ minHeight, maxHeight: maxHeight + 80 }}
              onClickCapture={(event) => {
                if ((event.target as HTMLElement).closest('a, form, button')) {
                  event.preventDefault()
                }
              }}
            >
              <div
                className={`mx-auto rounded-md border bg-white text-slate-800 shadow-xs overflow-hidden transition-all ${
                  previewDevice === 'mobile' ? 'max-w-[390px]' : 'w-full'
                }`}
              >
                {previewHtml.trim() ? (
                  <div
                    className={previewClassName}
                    dangerouslySetInnerHTML={{ __html: previewHtml }}
                  />
                ) : (
                  <p className="py-12 text-center text-xs text-muted-foreground italic">
                    Chưa có nội dung HTML để xem trước.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
})
