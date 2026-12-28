import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Alert, AlertDescription, AlertTitle } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/components/ui/tabs'
import { BuilderSession } from '../BuilderSession'
import { chromeError, chromeService } from '../service'
import type { ChromeSiteSettings, ChromeSlot } from '../types'

function SlotPane({
  siteSettings,
  slot,
  active,
  onDirty,
}: {
  siteSettings: ChromeSiteSettings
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

  if (query.isLoading) {
    return (
      <div aria-label={`Đang tải ${slot}`} aria-busy="true" className="flex flex-col gap-3">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (query.isError || !query.data) {
    const isForbidden = chromeError(query.error)?.status === 403
    return (
      <Alert variant="destructive">
        <AlertTitle>{isForbidden ? 'Không có quyền quản trị' : 'Không thể tải bố cục'}</AlertTitle>
        <AlertDescription>
          <p>
            {isForbidden
              ? 'Chỉ quản trị viên được chỉnh sửa Header & Footer.'
              : 'Kiểm tra kết nối và thử lại.'}
          </p>
          <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
            Thử lại
          </Button>
        </AlertDescription>
      </Alert>
    )
  }

  return (
    <BuilderSession
      initial={query.data}
      active={active}
      onDirty={onDirty}
      siteSettings={siteSettings}
    />
  )
}

export function HeaderFooterTab({
  siteSettings,
  isPageTabActive,
  dirty,
  onDirty,
}: {
  siteSettings: ChromeSiteSettings
  isPageTabActive: boolean
  dirty: { header: boolean; footer: boolean }
  onDirty: (slot: ChromeSlot, value: boolean) => void
}) {
  const [slot, setSlot] = useState<ChromeSlot>('header')

  return (
    <Tabs value={slot} onValueChange={(value) => setSlot(value as ChromeSlot)}>
      <TabsList>
        <TabsTrigger value="header" className="cursor-pointer">
          Header{dirty.header ? ' *' : ''}
        </TabsTrigger>
        <TabsTrigger value="footer" className="cursor-pointer">
          Footer{dirty.footer ? ' *' : ''}
        </TabsTrigger>
      </TabsList>
      {(['header', 'footer'] as const).map((item) => (
        <TabsContent key={item} value={item} forceMount className="data-[state=inactive]:hidden">
          <SlotPane
            slot={item}
            active={isPageTabActive && slot === item}
            onDirty={onDirty}
            siteSettings={siteSettings}
          />
        </TabsContent>
      ))}
    </Tabs>
  )
}
