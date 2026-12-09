import { useEffect, useRef, useState } from 'react'
import { useLayoutHistory } from './useLayoutHistory'
import { fieldEditKey } from './history'
import { readBackup, writeBackup, clearBackup, syncBackup } from './backup'
import { describeLayoutIssue } from './validation'
import { Button } from '@/shared/components/ui/button'
import { Alert, AlertDescription, AlertTitle } from '@/shared/components/ui/alert'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { chromeLayoutSchema, validLayout } from './schema'
import { chromeError, chromeService } from './service'
import { findBlock, withAdminLoginBlock, zones } from './operations'
import { Inspector } from './Inspector'
import { StructureEditor, type EditorPanel } from './StructureEditor'
import { PreviewFrame } from './PreviewFrame'
import type { RenderedLink } from './preview-protocol'
import { HistoryDialog } from './HistoryDialog'
import { BuilderHelpDialog } from './BuilderHelpDialog'
import {
  CloudOff,
  Eye,
  History,
  Monitor,
  MoreHorizontal,
  Pencil,
  Redo2,
  RotateCcw,
  Save,
  Send,
  Smartphone,
  Tablet,
  Undo2,
  type LucideIcon,
} from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu'

/** Small icon/text toggle group used in the builder toolbar. */
function Segmented<T extends string | number>({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: T
  onChange: (value: T) => void
  options: { value: T; label: string; icon?: LucideIcon; text?: string }[]
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="flex items-center rounded-md bg-muted p-0.5"
    >
      {options.map((option, index) => {
        const Icon = option.icon
        const selected = option.value === value
        return (
          <button
            key={String(option.value)}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            onKeyDown={(event) => {
              const key = event.key
              if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(key))
                return
              event.preventDefault()
              const next =
                key === 'Home'
                  ? 0
                  : key === 'End'
                    ? options.length - 1
                    : (index +
                        (key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 1) +
                        options.length) %
                      options.length
              onChange(options[next].value)
              event.currentTarget.parentElement
                ?.querySelectorAll<HTMLButtonElement>('button')
                [next]?.focus()
            }}
            aria-label={option.label}
            title={option.label}
            onClick={() => onChange(option.value)}
            className={`flex h-7 min-w-7 items-center justify-center rounded px-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
              selected
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {Icon ? <Icon className="h-4 w-4" /> : option.text}
          </button>
        )
      })}
    </div>
  )
}
import type { ChromeSiteSettings, ChromeLayout, ChromeSlot, ChromeState } from './types'

export function BuilderSession({
  siteSettings,
  initial,
  active,
  onDirty,
}: {
  siteSettings?: ChromeSiteSettings
  initial: ChromeState
  active: boolean
  onDirty: (slot: ChromeSlot, dirty: boolean) => void
}) {
  const [server, setServer] = useState(initial)
  const [startLayout] = useState(() =>
    withAdminLoginBlock(initial.draft ?? initial.published ?? initial.default_layout)
  )
  const history = useLayoutHistory(startLayout)
  const layout = history.value
  const [baseline, setBaseline] = useState(() => JSON.stringify(layout))
  const [selection, setSelection] = useState<string | null>(null)
  const [panel, setPanel] = useState<EditorPanel>('structure')
  const [recovery, setRecovery] = useState(() => readBackup(initial.slot))
  const [width, setWidth] = useState(1280)
  const [locale, setLocale] = useState<'vi' | 'en'>('vi')
  const [blockContent, setBlockContent] = useState<{
    id: string
    locale: 'vi' | 'en'
    links: RenderedLink[]
  } | null>(null)
  const [mode, setMode] = useState<'edit' | 'view'>('edit')
  const [historyOpen, setHistoryOpen] = useState(false)
  const [busy, setBusy] = useState('')
  const busyRef = useRef(false)
  const [uploads, setUploads] = useState(0)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [conflict, setConflict] = useState(false)
  const [forbidden, setForbidden] = useState(false)
  const [announcement, setAnnouncement] = useState('')
  const [confirm, setConfirm] = useState<{
    type: 'publish' | 'unpublish' | 'restore' | 'reload'
    version?: number
  } | null>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  const dirty = JSON.stringify(layout) !== baseline
  const locked = !!busy || uploads > 0 || forbidden || !!recovery
  const selectedBlock = selection ? findBlock(layout, selection) : undefined
  const zoneId =
    selectedBlock?.zone.id ??
    zones(layout).find((z) => z.zone.id === selection || z.row.id === selection)?.zone.id ??
    zones(layout)[0]?.zone.id ??
    ''
  const validation = chromeLayoutSchema.safeParse(layout)
  useEffect(() => {
    onDirty(initial.slot, dirty || uploads > 0 || !!busy)
  }, [dirty, uploads, busy, initial.slot, onDirty])
  useEffect(() => {
    syncBackup(layout, server.revision, dirty, !!recovery)
  }, [layout, dirty, recovery, server.revision])
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (!active || locked || !(event.ctrlKey || event.metaKey) || event.altKey) return
      if (
        event.target instanceof Element &&
        event.target.closest('input,textarea,select,[contenteditable="true"],[role="textbox"]')
      )
        return
      if (event.key.toLowerCase() === 'z') {
        event.preventDefault()
        setError('')
        setStatus('')
        if (event.shiftKey) history.redo()
        else history.undo()
      }
      if (event.key.toLowerCase() === 'y') {
        event.preventDefault()
        setError('')
        setStatus('')
        history.redo()
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [active, locked, history])
  const change = (
    next: ChromeLayout,
    focus?: string | null,
    message?: string,
    fieldKey: string | null = null
  ) => {
    if (locked) return
    if (next === layout || JSON.stringify(next) === JSON.stringify(layout)) {
      setStatus(
        'Bố cục không thay đổi. Kiểm tra đích, vị trí hiện tại và giới hạn hàng/vùng/khối hoặc 100 KB.'
      )
      setAnnouncement(
        'Bố cục không thay đổi: đích không hợp lệ, đã ở đúng vị trí hoặc đã đạt giới hạn.'
      )
      return
    }
    history.commit(next, fieldKey)
    setError('')
    setStatus('')
    if (focus) {
      setPanel('structure')
      setSelection(focus.startsWith('add-') ? focus.slice(4) : focus)
      requestAnimationFrame(() => document.getElementById(`chrome-${focus}`)?.focus())
    }
    if (message) setAnnouncement(message)
  }
  const fail = (err: unknown, action: string) => {
    const response = chromeError(err)
    if (response?.data?.error?.code === 'CHROME_REVISION_CONFLICT') setConflict(true)
    setForbidden(
      response?.status === 403 && response?.data?.error?.code !== 'CHROME_ORIGIN_REJECTED'
    )
    const code = response?.data?.error?.code
    setError(
      code === 'CHROME_REVISION_CONFLICT'
        ? 'Bố cục đã được thay đổi ở phiên khác. Bản chỉnh sửa của bạn vẫn được giữ. Tải lại bản máy chủ khi sẵn sàng.'
        : code === 'CHROME_NO_DRAFT'
          ? 'Máy chủ chưa có bản nháp. Lưu bản nháp rồi thử xuất bản lại.'
          : code === 'CHROME_NOT_PUBLISHED'
            ? 'Máy chủ không có bố cục đã xuất bản để gỡ. Lịch sử, bản nháp và chỉnh sửa của bạn được giữ nguyên.'
            : code === 'CHROME_ORIGIN_REJECTED'
              ? 'Máy chủ từ chối origin của trang quản trị. Kiểm tra cấu hình CORS trên backend. Bản chỉnh sửa được giữ nguyên.'
              : response?.status === 403
                ? 'Bạn không có quyền quản trị để thực hiện thao tác này. Bản chỉnh sửa vẫn được giữ.'
                : `Không thể ${action}. ${response?.data?.error?.message ?? 'Kiểm tra kết nối và thử lại.'} Bản chỉnh sửa vẫn được giữ.`
    )
    setStatus('')
    if (code === 'CHROME_NOT_PUBLISHED')
      setServer((current) => ({ ...current, published: null, published_version: null }))
  }
  const save = async (current: ChromeState) => {
    const parsed = chromeLayoutSchema.safeParse(layout)
    if (!parsed.success) throw new Error('invalid-layout')
    const updated = await chromeService.save(current.slot, current.revision, parsed.data)
    setServer(updated)
    setBaseline(JSON.stringify(layout))
    clearBackup(layout.slot)
    history.endGroup()
    return updated
  }
  const run = async (
    action: 'save' | 'publish' | 'unpublish' | 'restore' | 'reload',
    version?: number
  ) => {
    if (busyRef.current || uploads > 0) return
    if (action === 'save') returnFocus.current = document.activeElement as HTMLElement
    if (action === 'publish' && !validLayout(layout, layout.slot, true)) {
      setError('Cần ít nhất một khối và bố cục hợp lệ để xuất bản.')
      return
    }
    busyRef.current = true
    setBusy(action)
    setError('')
    setStatus('')
    if (dirty) writeBackup(layout, server.revision)
    try {
      let current = server
      if (action === 'save') {
        await save(current)
        setStatus('Đã lưu bản nháp. Website công khai chưa thay đổi.')
      }
      if (action === 'publish') {
        if (dirty || !current.draft) current = await save(current)
        const updated = await chromeService.publish(current.slot, current.revision)
        setServer(updated)
        clearBackup(layout.slot)
        history.endGroup()
        setStatus(
          `Đã xuất bản phiên bản ${updated.published_version}. Website có thể cần tối đa 60 giây để làm mới cache.`
        )
      }
      if (action === 'unpublish') {
        const updated = await chromeService.unpublish(current.slot, current.revision)
        setServer(updated)
        history.endGroup()
        setStatus(
          'Đã gỡ xuất bản. Theme cet-v2 trở lại bố cục gốc. Lịch sử và bản nháp được giữ nguyên.'
        )
      }
      if (action === 'restore' || action === 'reload') {
        const updated =
          action === 'restore'
            ? await chromeService.restore(current.slot, current.revision, version!)
            : await chromeService.get(current.slot)
        const next = withAdminLoginBlock(updated.draft ?? updated.published ?? updated.default_layout)
        setServer(updated)
        history.commit(next)
        setBaseline(JSON.stringify(next))
        clearBackup(layout.slot)
        setSelection(null)
        setConflict(false)
        setForbidden(false)
        setStatus(
          action === 'restore'
            ? `Đã khôi phục phiên bản ${version} vào bản nháp. Cần xuất bản để áp dụng lên website.`
            : 'Đã tải bản máy chủ. Có thể hoàn tác trong phiên để lấy lại bản cục bộ.'
        )
      }
      setConflict(false)
    } catch (err) {
      fail(
        err,
        action === 'publish'
          ? 'xuất bản'
          : action === 'unpublish'
            ? 'gỡ xuất bản'
            : action === 'restore'
              ? 'khôi phục'
              : action === 'reload'
                ? 'tải lại'
                : 'lưu bản nháp'
      )
    } finally {
      busyRef.current = false
      setBusy('')
      requestAnimationFrame(restoreFocus)
    }
  }
  const ask = (value: NonNullable<typeof confirm>) => {
    returnFocus.current = document.activeElement as HTMLElement
    setConfirm(value)
  }
  const restoreFocus = () => {
    const trigger = returnFocus.current
    const target =
      trigger?.isConnected && !trigger.matches(':disabled')
        ? trigger
        : document.getElementById(`chrome-status-${layout.slot}`)
    if (target?.getClientRects().length) target.focus({ preventScroll: true })
  }
  const inspect = (id: string) => {
    if (!findBlock(layout, id) && !layout.rows.some((row) => row.id === id)) return
    history.endGroup()
    setSelection(id)
    setPanel('inspector')
    requestAnimationFrame(() => {
      const inspector = document.getElementById(`chrome-inspector-${layout.slot}`)
      if (inspector) {
        inspector.scrollTop = 0
        inspector.focus({ preventScroll: true })
      }
    })
  }
  return (
    <div className="chrome-builder">
      {recovery && (
        <Alert>
          <AlertTitle>Có chỉnh sửa chưa lưu trong tab này</AlertTitle>
          <AlertDescription>
            <p>
              Bản khôi phục dựa trên revision {recovery.base_revision}; máy chủ hiện ở revision{' '}
              {server.revision}. Bạn có thể khôi phục để tiếp tục, hệ thống vẫn kiểm tra xung đột
              khi lưu.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={() => {
                  history.commit(withAdminLoginBlock(recovery.layout))
                  setServer((current) => ({ ...current, revision: recovery.base_revision }))
                  clearBackup(layout.slot)
                  setRecovery(null)
                  setStatus('Đã khôi phục chỉnh sửa chưa lưu. Chưa thay đổi website công khai.')
                }}
              >
                Khôi phục chỉnh sửa chưa lưu
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  clearBackup(layout.slot)
                  setRecovery(null)
                }}
              >
                Bỏ bản khôi phục
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      )}
      <fieldset
        disabled={locked}
        className="flex min-w-0 flex-wrap items-center gap-2 rounded-lg border bg-card px-2 py-1.5"
      >
        <Segmented<number>
          label="Thiết bị xem trước"
          value={width}
          onChange={setWidth}
          options={[
            { value: 1280, label: 'Máy tính (1280px)', icon: Monitor },
            { value: 768, label: 'Máy tính bảng (768px)', icon: Tablet },
            { value: 390, label: 'Điện thoại (390px)', icon: Smartphone },
          ]}
        />
        <Segmented<'vi' | 'en'>
          label="Ngôn ngữ xem trước"
          value={locale}
          onChange={setLocale}
          options={[
            { value: 'vi', label: 'Tiếng Việt', text: 'VI' },
            { value: 'en', label: 'English', text: 'EN' },
          ]}
        />
        <Segmented<'edit' | 'view'>
          label="Chế độ xem trước"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'edit', label: 'Sửa: bấm vào khối để chọn', icon: Pencil },
            { value: 'view', label: 'Xem tương tác như khách truy cập', icon: Eye },
          ]}
        />
        <div className="mx-1 h-6 w-px bg-border" aria-hidden />
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          title="Hoàn tác (Ctrl+Z)"
          aria-label="Hoàn tác"
          disabled={!history.canUndo || locked}
          onClick={() => {
            history.undo()
            setError('')
            setStatus('')
          }}
        >
          <Undo2 className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          title="Làm lại (Ctrl+Y)"
          aria-label="Làm lại"
          disabled={!history.canRedo || locked}
          onClick={() => {
            history.redo()
            setError('')
            setStatus('')
          }}
        >
          <Redo2 className="h-4 w-4" />
        </Button>
        <span
          id={`chrome-status-${layout.slot}`}
          role="status"
          tabIndex={-1}
          className="ml-auto flex items-center gap-1.5 truncate text-xs text-muted-foreground"
          title={`Revision ${server.revision}`}
        >
          <span
            aria-hidden
            className={`h-2 w-2 shrink-0 rounded-full ${busy ? 'bg-amber-500' : dirty ? 'bg-orange-500' : 'bg-emerald-500'}`}
          />
          {busy ? 'Đang xử lý…' : status || (dirty ? 'Chưa lưu' : 'Đã lưu')}
          {' · '}
          {server.published_version
            ? `Đang công khai v${server.published_version}`
            : 'Chưa xuất bản'}
        </span>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              title="Thao tác khác"
              aria-label="Thao tác khác"
            >
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuItem onSelect={() => setHistoryOpen(true)}>
              <History className="mr-2 h-4 w-4" />
              Lịch sử xuất bản
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() =>
                change(
                  structuredClone(server.default_layout),
                  null,
                  'Đã nạp bố cục gốc. Có thể hoàn tác.'
                )
              }
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              Nạp bố cục gốc
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              disabled={!server.published || conflict}
              className="text-destructive focus:text-destructive"
              onSelect={() => ask({ type: 'unpublish' })}
            >
              <CloudOff className="mr-2 h-4 w-4" />
              {busy === 'unpublish' ? 'Đang gỡ xuất bản…' : 'Gỡ xuất bản…'}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <BuilderHelpDialog />
        <Button
          variant="outline"
          size="sm"
          disabled={locked || !validation.success || conflict}
          onClick={() => void run('save')}
        >
          <Save className="mr-1.5 h-4 w-4" />
          {busy === 'save' ? 'Đang lưu…' : 'Lưu nháp'}
        </Button>
        <Button
          size="sm"
          disabled={locked || !validLayout(layout, layout.slot, true) || conflict}
          onClick={() => ask({ type: 'publish' })}
        >
          <Send className="mr-1.5 h-4 w-4" />
          {busy === 'publish' ? 'Đang xuất bản…' : 'Xuất bản…'}
        </Button>
      </fieldset>
      <HistoryDialog
        state={server}
        disabled={locked}
        open={historyOpen}
        onOpenChange={setHistoryOpen}
        onRestore={(version) => {
          setHistoryOpen(false)
          ask({ type: 'restore', version })
        }}
      />
      {error && (
        <Alert variant="destructive">
          <AlertTitle>Thao tác chưa hoàn tất</AlertTitle>
          <AlertDescription>
            <p>{error}</p>
          </AlertDescription>
        </Alert>
      )}
      {conflict && (
        <Alert variant="destructive">
          <AlertTitle>Bố cục đã thay đổi ở phiên khác</AlertTitle>
          <AlertDescription>
            <p>
              Chỉnh sửa cục bộ được giữ nguyên. Xung đột cần được giải quyết trước khi lưu hoặc xuất
              bản.
            </p>
            <Button variant="outline" onClick={() => ask({ type: 'reload' })}>
              Tải lại bản máy chủ…
            </Button>
          </AlertDescription>
        </Alert>
      )}
      {!validation.success && (
        <Alert variant="destructive">
          <AlertTitle>Kiểm tra bố cục trước khi lưu</AlertTitle>
          <AlertDescription>
            <ul className="list-inside list-disc">
              {validation.error.issues.slice(0, 8).map((issue, i) => (
                <li key={i}>
                  <Button
                    variant="link"
                    className="h-auto whitespace-normal text-left"
                    onClick={() => {
                      const described = describeLayoutIssue(layout, issue)
                      if (described.id) inspect(described.id)
                    }}
                  >
                    {describeLayoutIssue(layout, issue).label}
                  </Button>
                  : {describeLayoutIssue(layout, issue).message}
                </li>
              ))}
            </ul>
          </AlertDescription>
          <p className="text-xs text-muted-foreground">
            Xem trước và bản khôi phục giữ bố cục hợp lệ gần nhất trong khi bạn hoàn tất các trường
            này.
          </p>
        </Alert>
      )}
      <fieldset disabled={locked} className="min-w-0">
        <StructureEditor
          layout={layout}
          selection={selection}
          zoneId={zoneId}
          onSelect={(id) => {
            if (findBlock(layout, id)) {
              inspect(id)
              return
            }
            history.endGroup()
            setSelection(id)
            const inspector = document.getElementById(`chrome-inspector-${layout.slot}`)
            if (inspector) inspector.scrollTop = 0
          }}
          onChange={change}
          panel={panel}
          onPanelChange={setPanel}
          preview={
            active ? (
              <PreviewFrame
                layout={history.lastValid}
                locale={locale}
                width={width}
                mode={mode}
                selectedId={selectedBlock?.block.id ?? null}
                onSelect={inspect}
                onContent={(id, links) => setBlockContent({ id, locale, links })}
              />
            ) : null
          }
          inspector={
            <Inspector
              siteSettings={siteSettings}
              renderedLinks={blockContent?.id === selection && blockContent?.locale === locale
                ? blockContent.links
                : undefined}
              locale={locale}
              layout={layout}
              selection={selection}
              onChange={(next) => change(next, undefined, undefined, fieldEditKey(layout, next))}
              onUploadStateChange={(busy) => setUploads((n) => Math.max(0, n + (busy ? 1 : -1)))}
            />
          }
        />
      </fieldset>
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </div>
      <Dialog
        open={!!confirm}
        onOpenChange={(open) => {
          if (!open) setConfirm(null)
        }}
      >
        <DialogContent
          showCloseButton={false}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            restoreFocus()
          }}
        >
          <DialogHeader>
            <DialogTitle>
              {confirm?.type === 'publish'
                ? 'Xuất bản bố cục?'
                : confirm?.type === 'unpublish'
                  ? 'Gỡ xuất bản bố cục?'
                  : confirm?.type === 'restore'
                    ? `Khôi phục phiên bản ${confirm.version}?`
                    : 'Tải lại bản máy chủ?'}
            </DialogTitle>
            <DialogDescription>
              {confirm?.type === 'publish'
                ? 'Bản nháp sẽ thay đổi Header/Footer công khai. Nếu có chỉnh sửa chưa lưu, hệ thống lưu trước và chỉ xuất bản khi lưu thành công.'
                : confirm?.type === 'unpublish'
                  ? 'Theme cet-v2 sẽ trở lại bố cục gốc. Lịch sử và bản nháp được giữ nguyên. Các chỉnh sửa chưa lưu vẫn ở trong trình chỉnh sửa.'
                  : confirm?.type === 'restore'
                    ? 'Bản chỉnh sửa hiện tại sẽ được thay bằng phiên bản này trong bản nháp. Website công khai chưa thay đổi. Bạn có thể hoàn tác trong phiên.'
                    : 'Bản cục bộ sẽ được thay bằng bản máy chủ. Bạn có thể hoàn tác trong phiên để lấy lại bản cục bộ.'}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirm(null)}>
              Hủy
            </Button>
            <Button
              onClick={() => {
                const action = confirm
                setConfirm(null)
                if (action) void run(action.type, action.version)
              }}
            >
              Xác nhận
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
