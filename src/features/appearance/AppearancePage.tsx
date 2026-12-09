import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  AlertCircle,
  Image as ImageIcon,
  LayoutTemplate,
  Link2,
  Loader2,
  Palette,
  RefreshCw,
  Save,
} from 'lucide-react'
import { toast } from 'sonner'
import { isAdminUser, useAuthStore } from '@/stores/authStore'
import { UnsavedSettingsGuard } from '@/features/settings/components/UnsavedSettingsGuard'
import { settingService } from '@/features/settings/services/settingService'
import type { SiteSettings, UpdateSiteSettingsPayload } from '@/features/settings/types'
import { Alert, AlertDescription, AlertTitle } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import { Form } from '@/shared/components/ui/form'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/components/ui/tabs'
import { clearBackup } from './backup'
import { AppearanceHelpDialog, type AppearanceTabKey } from './AppearanceHelpDialog'
import { BrandingTab } from './tabs/BrandingTab'
import { ContactLinksTab } from './tabs/ContactLinksTab'
import { HeaderFooterTab } from './tabs/HeaderFooterTab'
import { ThemeEffectsTab } from './tabs/ThemeEffectsTab'
import {
  siteSettingsSchema,
  toSettingsFormDefaults,
  type SettingsFormValues,
} from './tabs/settingsFormSchema'
import type { ChromeSlot } from './types'
import './appearance.css'

const VALID_TABS = new Set<AppearanceTabKey>([
  'header-footer',
  'theme-effects',
  'branding',
  'contact-links',
])

function resolveTab(raw: string | null): AppearanceTabKey {
  if (raw && VALID_TABS.has(raw as AppearanceTabKey)) {
    return raw as AppearanceTabKey
  }
  return 'header-footer'
}

function AppearanceWorkspace({
  initialSettings,
  onSaveSettings,
  isSavingSettings,
}: {
  initialSettings: SiteSettings
  onSaveSettings: (payload: UpdateSiteSettingsPayload) => Promise<SiteSettings>
  isSavingSettings: boolean
}) {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = resolveTab(searchParams.get('tab'))
  const [chromeDirty, setChromeDirty] = useState({ header: false, footer: false })
  const [uploadingCount, setUploadingCount] = useState(0)
  const leaveFocus = useRef<HTMLElement | null>(null)

  const form = useForm<SettingsFormValues>({
    resolver: zodResolver(siteSettingsSchema),
    defaultValues: toSettingsFormDefaults(initialSettings),
  })
  const [address_vi, address_en, phone, email, website, facebook_url] = useWatch({
    control: form.control,
    name: ['address_vi', 'address_en', 'phone', 'email', 'website', 'facebook_url'],
  })

  const onChromeDirty = useCallback(
    (slot: ChromeSlot, value: boolean) =>
      setChromeDirty((old) => (old[slot] === value ? old : { ...old, [slot]: value })),
    []
  )

  const onUploadStateChange = useCallback(
    (busy: boolean) => setUploadingCount((count) => Math.max(0, count + (busy ? 1 : -1))),
    []
  )

  const isSettingsDirty = form.formState.isDirty
  const hasUnsaved =
    chromeDirty.header || chromeDirty.footer || isSettingsDirty || uploadingCount > 0

  useEffect(() => {
    if (!hasUnsaved) return
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [hasUnsaved])

  const handleTabChange = (next: string) => {
    const tab = resolveTab(next)
    const params = new URLSearchParams(searchParams)
    if (tab === 'header-footer') params.delete('tab')
    else params.set('tab', tab)
    setSearchParams(params, { replace: true })
  }

  const handleSettingsSubmit = async (values: SettingsFormValues) => {
    try {
      const updated = await onSaveSettings({
        ...values,
        special_effect: {
          ...values.special_effect,
          start_date: values.special_effect.start_date || null,
          end_date: values.special_effect.end_date || null,
        },
        footer_builder: initialSettings.footer_builder ?? null,
        header_logo_object_key: values.header_logo_object_key || null,
        footer_logo_object_key: values.footer_logo_object_key || null,
        fanpage_image_object_key: values.fanpage_image_object_key || null,
      })
      form.reset(toSettingsFormDefaults(updated))
    } catch {
      // Error notification is handled in saveMutation.onError
    }
  }

  const showSettingsSaveButton = activeTab !== 'header-footer' || isSettingsDirty

  return (
    <div
      className="flex min-w-0 flex-col gap-5 text-left"
      onFocusCapture={(event) => {
        if (
          event.target instanceof HTMLElement &&
          !event.target.closest('[role="dialog"],[role="alertdialog"]')
        ) {
          leaveFocus.current = event.target
        }
      }}
      onKeyDownCapture={(event) => {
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
        ) {
          requestAnimationFrame(() => leaveFocus.current?.focus())
        }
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
        ) {
          requestAnimationFrame(() => leaveFocus.current?.focus())
        }
      }}
    >
      <UnsavedSettingsGuard dirty={hasUnsaved} />

      {/* Top Header & Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
        <div className="flex items-center gap-2.5">
          <Palette className="h-6 w-6 text-primary shrink-0" />
          <h1 className="text-2xl font-bold tracking-tight">Giao diện & Bố cục</h1>
        </div>
        <div className="flex items-center gap-2">
          {showSettingsSaveButton && (
            <Button
              type="button"
              disabled={isSavingSettings || uploadingCount > 0}
              onClick={() =>
                void form.handleSubmit(handleSettingsSubmit, () =>
                  toast.error('Vui lòng kiểm tra các trường bắt buộc hoặc định dạng mã màu/ngày.')
                )()
              }
              className="h-9 gap-1.5 px-4 text-xs font-semibold cursor-pointer"
            >
              {isSavingSettings ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {isSavingSettings
                ? 'Đang lưu...'
                : uploadingCount > 0
                  ? 'Đang tải ảnh…'
                  : 'Lưu cấu hình'}
            </Button>
          )}
          <AppearanceHelpDialog activeTab={activeTab} />
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-5">
        <TabsList className="flex h-auto w-full flex-wrap justify-start rounded-lg border bg-muted/60 p-1">
          <TabsTrigger
            value="header-footer"
            className="gap-1.5 text-xs font-semibold cursor-pointer"
          >
            <LayoutTemplate className="h-3.5 w-3.5" />
            Header & Footer{chromeDirty.header || chromeDirty.footer ? ' *' : ''}
          </TabsTrigger>
          <TabsTrigger
            value="theme-effects"
            className="gap-1.5 text-xs font-semibold cursor-pointer"
          >
            <Palette className="h-3.5 w-3.5" />
            Màu sắc & Hiệu ứng ngày lễ
          </TabsTrigger>
          <TabsTrigger value="branding" className="gap-1.5 text-xs font-semibold cursor-pointer">
            <ImageIcon className="h-3.5 w-3.5" />
            Logo & Nhận diện
          </TabsTrigger>
          <TabsTrigger
            value="contact-links"
            className="gap-1.5 text-xs font-semibold cursor-pointer"
          >
            <Link2 className="h-3.5 w-3.5" />
            Liên hệ, Lối tắt & Bản quyền
          </TabsTrigger>
        </TabsList>

        <TabsContent value="header-footer" forceMount className="data-[state=inactive]:hidden">
          <HeaderFooterTab
            siteSettings={{ ...initialSettings, address_vi, address_en, phone, email, website, facebook_url }}
            isPageTabActive={activeTab === 'header-footer'}
            dirty={chromeDirty}
            onDirty={onChromeDirty}
          />
        </TabsContent>

        <Form {...form}>
          <form
            onSubmit={(event) =>
              void form.handleSubmit(handleSettingsSubmit, () =>
                toast.error('Vui lòng kiểm tra các trường bắt buộc hoặc định dạng mã màu/ngày.')
              )(event)
            }
          >
            <fieldset disabled={isSavingSettings || uploadingCount > 0} className="min-w-0">
              <TabsContent
                value="theme-effects"
                forceMount
                className="data-[state=inactive]:hidden"
              >
                <ThemeEffectsTab form={form} onUploadStateChange={onUploadStateChange} />
              </TabsContent>

              <TabsContent value="branding" forceMount className="data-[state=inactive]:hidden">
                <BrandingTab
                  form={form}
                  disabled={isSavingSettings}
                  onUploadStateChange={onUploadStateChange}
                />
              </TabsContent>

              <TabsContent
                value="contact-links"
                forceMount
                className="data-[state=inactive]:hidden"
              >
                <ContactLinksTab form={form} />
              </TabsContent>
            </fieldset>
          </form>
        </Form>
      </Tabs>
    </div>
  )
}

export function AppearancePage() {
  const user = useAuthStore((s) => s.user)
  const queryClient = useQueryClient()

  const settingsQuery = useQuery({
    queryKey: ['site-settings'],
    queryFn: settingService.getSiteSettings,
    enabled: isAdminUser(user),
    refetchOnWindowFocus: false,
  })

  const saveMutation = useMutation({
    mutationFn: settingService.updateSiteSettings,
    onSuccess: (updated) => {
      queryClient.setQueryData(['site-settings'], updated)
      toast.success('Đã lưu cấu hình giao diện thành công!')
    },
    onError: (err: unknown) => {
      const detail = (err as { response?: { data?: { detail?: { msg?: string }[] } } })?.response
        ?.data?.detail
      const msg =
        (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error
          ?.message ||
        detail?.[0]?.msg ||
        'Không thể lưu cấu hình giao diện.'
      toast.error(msg)
    },
  })

  if (!isAdminUser(user)) {
    return (
      <Alert>
        <AlertTitle>Không có quyền truy cập</AlertTitle>
        <AlertDescription>
          Chỉ quản trị viên được phép chỉnh sửa Giao diện & Bố cục.
        </AlertDescription>
      </Alert>
    )
  }

  if (settingsQuery.isLoading) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-24">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
        <p className="text-xs font-medium text-muted-foreground">Đang tải cấu hình giao diện...</p>
      </div>
    )
  }

  if (settingsQuery.isError || !settingsQuery.data) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Không thể tải cấu hình giao diện</AlertTitle>
        <AlertDescription className="flex flex-wrap items-center gap-3">
          <span>Kiểm tra kết nối đến máy chủ và thử lại.</span>
          <Button variant="outline" size="sm" onClick={() => void settingsQuery.refetch()}>
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Thử lại
          </Button>
        </AlertDescription>
      </Alert>
    )
  }

  return (
    <AppearanceWorkspace
      initialSettings={settingsQuery.data}
      onSaveSettings={(payload) => saveMutation.mutateAsync(payload)}
      isSavingSettings={saveMutation.isPending}
    />
  )
}

export default AppearancePage
