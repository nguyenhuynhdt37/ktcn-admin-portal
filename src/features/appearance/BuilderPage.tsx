import { useCallback, useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { isAdminUser, useAuthStore } from '@/stores/authStore'
import { UnsavedSettingsGuard } from '@/features/settings/components/UnsavedSettingsGuard'
import { Button } from '@/shared/components/ui/button'
import { Alert, AlertTitle, AlertDescription } from '@/shared/components/ui/alert'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/components/ui/tabs'
import { BuilderSession } from './BuilderSession'
import { chromeError, chromeService } from './service'
import type { ChromeSlot } from './types'
import './appearance.css'
import { clearBackup } from './backup'

function Slot({
  slot,
  active,
  onDirty,
}: {
  slot: ChromeSlot
  active: boolean
  onDirty: (slot: ChromeSlot, dirty: boolean) => void
}) {
  const query = useQuery({
    queryKey: ['chrome-builder', slot],
    queryFn: () => chromeService.get(slot),
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    staleTime: Infinity,
    gcTime: 0,
  })
  if (query.isLoading)
    return (
      <div aria-label={`Đang tải ${slot}`} aria-busy="true" className="flex flex-col gap-3">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  if (query.isError || !query.data)
    return (
      <Alert variant="destructive">
        <AlertTitle>
          {chromeError(query.error)?.status === 403
            ? 'Bạn không có quyền quản trị'
            : 'Không thể tải bố cục'}
        </AlertTitle>
        <AlertDescription>
          <p>
            {chromeError(query.error)?.status === 403
              ? 'Chỉ quản trị viên được chỉnh sửa Header & Footer.'
              : 'Kiểm tra kết nối và thử lại.'}
          </p>
          <Button variant="outline" onClick={() => void query.refetch()}>
            Thử lại
          </Button>
        </AlertDescription>
      </Alert>
    )
  return <BuilderSession initial={query.data} active={active} onDirty={onDirty} />
}
export default function BuilderPage() {
  const user = useAuthStore((s) => s.user)
  const [active, setActive] = useState<ChromeSlot>('header')
  const [dirty, setDirty] = useState({ header: false, footer: false })
  const leaveFocus = useRef<HTMLElement | null>(null)
  const onDirty = useCallback(
    (slot: ChromeSlot, value: boolean) =>
      setDirty((old) => (old[slot] === value ? old : { ...old, [slot]: value })),
    []
  )
  const unsaved = dirty.header || dirty.footer
  useEffect(() => {
    if (!unsaved) return
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [unsaved])
  if (!isAdminUser(user))
    return (
      <Alert>
        <AlertTitle>Không có quyền truy cập</AlertTitle>
        <AlertDescription>Chỉ quản trị viên được thiết kế Header & Footer.</AlertDescription>
      </Alert>
    )
  return (
    <div
      className="flex min-w-0 flex-col gap-4"
      onFocusCapture={(event) => {
        if (
          event.target instanceof HTMLElement &&
          !event.target.closest('[role="dialog"],[role="alertdialog"]')
        )
          leaveFocus.current = event.target
      }}
      onKeyDownCapture={(event) => {
        // The shared leave guard exposes cancellation through its Cancel control.
        if (event.key === 'Escape' && event.target instanceof Element) {
          const cancel = event.target
            .closest('[role="alertdialog"]')
            ?.querySelector<HTMLButtonElement>('[data-slot="alert-dialog-cancel"]')
          if (cancel) {
            event.preventDefault()
            event.stopPropagation()
            cancel.click()
          }
        }
      }}
      onClick={(event) => {
        if (
          event.target instanceof Element &&
          event.target.closest('[data-slot="alert-dialog-cancel"]')
        )
          requestAnimationFrame(() => leaveFocus.current?.focus())
      }}
      onClickCapture={(event) => {
        if (
          event.target instanceof Element &&
          event.target.closest('[data-slot="alert-dialog-action"]')
        ) {
          clearBackup('header')
          clearBackup('footer')
        }
      }}
      onAnimationEndCapture={(event) => {
        if (
          event.target instanceof HTMLElement &&
          event.target.dataset.slot === 'alert-dialog-content' &&
          event.target.dataset.state === 'closed'
        )
          requestAnimationFrame(() => leaveFocus.current?.focus())
      }}
    >
      <UnsavedSettingsGuard dirty={unsaved} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Header & Footer</h1>
          <p className="text-sm text-muted-foreground">
            Chỉ áp dụng cho theme cet-v2 · Lưu bản nháp trước khi xuất bản.
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link to="/settings">Logo, liên hệ & liên kết</Link>
        </Button>
      </div>
      <Tabs value={active} onValueChange={(value) => setActive(value as ChromeSlot)}>
        <TabsList>
          <TabsTrigger value="header">Header{dirty.header ? ' *' : ''}</TabsTrigger>
          <TabsTrigger value="footer">Footer{dirty.footer ? ' *' : ''}</TabsTrigger>
        </TabsList>
        {(['header', 'footer'] as const).map((slot) => (
          <TabsContent key={slot} value={slot} forceMount className="data-[state=inactive]:hidden">
            <Slot slot={slot} active={active === slot} onDirty={onDirty} />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  )
}
