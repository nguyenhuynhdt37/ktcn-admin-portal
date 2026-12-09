import { useEffect, useRef, useState } from 'react'
import { env } from '@/app/config/env'
import { Button } from '@/shared/components/ui/button'
import { Alert, AlertDescription, AlertTitle } from '@/shared/components/ui/alert'
import { PREVIEW_SOURCE, validatePreviewMessage, type RenderedLink } from './preview-protocol'
import { findBlock } from './operations'
import type { ChromeLayout } from './types'

interface Props {
  layout: ChromeLayout
  locale: 'vi' | 'en'
  mode: 'edit' | 'view'
  selectedId: string | null
  width: number
  onSelect: (id: string) => void
  onContent: (id: string, links: RenderedLink[]) => void
}
function Frame({
  layout,
  locale,
  mode,
  selectedId,
  width,
  onSelect,
  onContent,
  onRetry,
}: Props & { onRetry: () => void }) {
  const iframe = useRef<HTMLIFrameElement>(null)
  const container = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [height, setHeight] = useState(400)
  const [availableWidth, setAvailableWidth] = useState(width)
  const origin = new URL(env.VITE_PUBLIC_SITE_URL).origin
  const latest = useRef({ layout, mode, selectedId, onSelect, onContent })
  useEffect(() => {
    latest.current = { layout, mode, selectedId, onSelect, onContent }
  }, [layout, mode, selectedId, onSelect, onContent])
  useEffect(() => {
    let connected = false
    const hello = window.setInterval(() => {
      if (!connected)
        iframe.current?.contentWindow?.postMessage(
          { source: PREVIEW_SOURCE, type: 'hello' },
          origin
        )
    }, 1000)
    const timer = window.setTimeout(() => {
      window.clearInterval(hello)
      if (!connected)
        setError(
          'Không kết nối được sau 10 giây. Kiểm tra URL website, route /builder-preview và BUILDER_PREVIEW_ADMIN_ORIGINS trên website, rồi thử lại. Bạn vẫn có thể chỉnh sửa và lưu bản nháp.'
        )
    }, 10000)
    const receive = (event: MessageEvent) => {
      const message = validatePreviewMessage(event, iframe.current?.contentWindow, origin)
      if (!message) return
      if (message.type === 'ready') {
        connected = true
        window.clearInterval(hello)
        window.clearTimeout(timer)
        setReady(true)
        setError('')
        const current = latest.current
        iframe.current?.contentWindow?.postMessage(
          {
            source: PREVIEW_SOURCE,
            type: 'render',
            slot: current.layout.slot,
            layout: current.layout,
            mode: current.mode,
            selectedId: current.selectedId,
          },
          origin
        )
      }
      if (message.type === 'height') {
        setHeight(Math.max(80, message.height))
        setError('')
      }
      if (message.type === 'rejected')
        setError(
          `Website từ chối bản xem trước: ${message.reason}. Kiểm tra các trường và thử lại.`
        )
      if (
        message.type === 'select' &&
        latest.current.mode === 'edit' &&
        findBlock(latest.current.layout, message.blockId)
      )
        latest.current.onSelect(message.blockId)
      if (
        message.type === 'content' &&
        latest.current.mode === 'edit' &&
        latest.current.selectedId === message.blockId
      )
        latest.current.onContent(message.blockId, message.links)
    }
    window.addEventListener('message', receive)
    const observer = new ResizeObserver((entries) =>
      setAvailableWidth(entries[0].contentRect.width)
    )
    if (container.current) observer.observe(container.current)
    return () => {
      window.clearTimeout(timer)
      window.clearInterval(hello)
      window.removeEventListener('message', receive)
      observer.disconnect()
    }
  }, [origin])
  useEffect(() => {
    if (ready)
      iframe.current?.contentWindow?.postMessage(
        { source: PREVIEW_SOURCE, type: 'render', slot: layout.slot, layout, mode, selectedId },
        origin
      )
  }, [ready, layout, mode, selectedId, origin])
  const scale = Math.min(1, availableWidth / width)
  return (
    <section aria-label="Xem trước website" className="flex min-w-0 flex-col gap-3">
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Chưa tải được bản xem trước</AlertTitle>
          <AlertDescription>
            <p>{error}</p>
            <Button variant="outline" onClick={onRetry}>
              Thử kết nối lại
            </Button>
            <a
              href={origin}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center px-3 text-sm underline"
            >
              Mở website ở tab riêng
            </a>
            <p className="text-xs">
              Nếu website mở được nhưng khung này bị chặn, hãy thử quản trị trong tab trình duyệt
              riêng. Bản nháp vẫn được giữ an toàn.
            </p>
          </AlertDescription>
        </Alert>
      ) : (
        <p role="status" className="text-xs text-muted-foreground">
          {ready
            ? `${width}px · ${mode === 'edit' ? 'Bấm một khối để chọn' : 'Thử menu trong chế độ xem'}`
            : 'Đang kết nối với website…'}
        </p>
      )}
      <div ref={container} className="min-w-0 overflow-hidden rounded-md border bg-muted">
        <div style={{ height: height * scale, position: 'relative' }}>
          <iframe
            ref={iframe}
            onLoad={() =>
              iframe.current?.contentWindow?.postMessage(
                { source: PREVIEW_SOURCE, type: 'hello' },
                origin
              )
            }
            title={`Xem trước ${layout.slot} ${locale.toUpperCase()}`}
            src={`${origin}/builder-preview?locale=${locale}`}
            sandbox="allow-scripts allow-same-origin"
            referrerPolicy="strict-origin-when-cross-origin"
            style={{
              width,
              height,
              border: 0,
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
              position: 'absolute',
              left: 0,
              top: 0,
            }}
          />
        </div>
      </div>
    </section>
  )
}
export function PreviewFrame(props: Props) {
  const [retry, setRetry] = useState(0)
  return (
    <Frame key={`${props.locale}-${retry}`} {...props} onRetry={() => setRetry((n) => n + 1)} />
  )
}
