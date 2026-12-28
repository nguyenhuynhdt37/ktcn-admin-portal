import { useWatch, type UseFormReturn } from 'react-hook-form'
import { Check, Palette } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card'
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/shared/components/ui/form'
import { Input } from '@/shared/components/ui/input'
import { cn } from '@/lib/utils'
import {
  HEX_COLOR_REGEX,
  THEME_PRESET_OPTIONS,
  type SettingsFormValues,
} from './settingsFormSchema'

export function useResolvedThemeHex(form: UseFormReturn<SettingsFormValues>): string {
  const themePreset = useWatch({ control: form.control, name: 'theme_preset' })
  const customColor = useWatch({ control: form.control, name: 'custom_theme_color' })
  if (themePreset === 'custom') {
    return HEX_COLOR_REGEX.test(customColor || '') ? customColor : '#860012'
  }
  return THEME_PRESET_OPTIONS.find((item) => item.value === themePreset)?.color || '#860012'
}

export function ThemeColorCard({ form }: { form: UseFormReturn<SettingsFormValues> }) {
  const themePreset = useWatch({ control: form.control, name: 'theme_preset' })
  const customColor = useWatch({ control: form.control, name: 'custom_theme_color' })
  const activeHex = useResolvedThemeHex(form)

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Palette className="h-4.5 w-4.5 text-primary" />
            Bảng màu chủ đạo Website
          </CardTitle>
          <div className="flex items-center gap-2 rounded-full border bg-muted/30 px-3 py-1 text-xs">
            <span
              className="h-3.5 w-3.5 rounded-full border border-black/15"
              style={{ backgroundColor: activeHex }}
            />
            <span className="font-mono font-semibold uppercase">{activeHex}</span>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {THEME_PRESET_OPTIONS.map((preset) => {
            const selected = themePreset === preset.value
            return (
              <button
                key={preset.value}
                type="button"
                onClick={() => form.setValue('theme_preset', preset.value, { shouldDirty: true })}
                className={cn(
                  'flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition-all cursor-pointer',
                  selected
                    ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                    : 'hover:border-primary/40 hover:bg-muted/30'
                )}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="flex h-8 w-8 shrink-0 overflow-hidden rounded-lg border border-black/10 shadow-2xs"
                    aria-hidden="true"
                  >
                    <span className="h-full w-2/3" style={{ backgroundColor: preset.color }} />
                    <span className="h-full w-1/3" style={{ backgroundColor: preset.dark }} />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-foreground">{preset.label}</p>
                    <p className="font-mono text-[10px] uppercase text-muted-foreground">
                      {preset.color}
                    </p>
                  </div>
                </div>
                {selected && <Check className="h-4 w-4 shrink-0 text-primary" />}
              </button>
            )
          })}

          <button
            type="button"
            onClick={() => form.setValue('theme_preset', 'custom', { shouldDirty: true })}
            className={cn(
              'flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition-all cursor-pointer sm:col-span-2',
              themePreset === 'custom'
                ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                : 'hover:border-primary/40 hover:bg-muted/30'
            )}
          >
            <div className="flex items-center gap-2.5">
              <span
                className="h-8 w-8 shrink-0 rounded-lg border border-black/15 shadow-2xs"
                style={{
                  backgroundColor: HEX_COLOR_REGEX.test(customColor || '')
                    ? customColor
                    : '#860012',
                }}
              />
              <div>
                <p className="text-xs font-semibold text-foreground">Màu tùy chỉnh (Mã HEX)</p>
                <p className="text-[10px] text-muted-foreground">
                  Tự động nội suy sắc độ đậm/nhạt đồng bộ toàn trang
                </p>
              </div>
            </div>
            {themePreset === 'custom' && <Check className="h-4 w-4 shrink-0 text-primary" />}
          </button>
        </div>

        {themePreset === 'custom' && (
          <div className="flex flex-wrap items-end gap-3 rounded-xl border bg-muted/20 p-3.5">
            <FormField
              control={form.control}
              name="custom_theme_color"
              render={({ field }) => (
                <FormItem className="space-y-1.5">
                  <FormLabel className="text-xs font-semibold">Mã màu HEX (#RRGGBB)</FormLabel>
                  <FormControl>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        aria-label="Chọn màu tùy chỉnh"
                        value={HEX_COLOR_REGEX.test(field.value) ? field.value : '#860012'}
                        onChange={(e) => field.onChange(e.target.value)}
                        className="h-9 w-12 cursor-pointer rounded border bg-background p-0.5"
                      />
                      <Input
                        {...field}
                        placeholder="#860012"
                        maxLength={7}
                        className="h-9 w-36 bg-background font-mono text-xs uppercase"
                      />
                    </div>
                  </FormControl>
                  <FormMessage className="text-[10px]" />
                </FormItem>
              )}
            />
          </div>
        )}

        <div className="overflow-hidden rounded-xl border">
          <div
            className="flex items-center justify-between px-4 py-2.5 text-xs font-semibold text-white"
            style={{ backgroundColor: activeHex }}
          >
            <span>TRƯỜNG KỸ THUẬT VÀ CÔNG NGHỆ · ĐẠI HỌC VINH</span>
            <span className="rounded bg-white/20 px-2 py-0.5 text-[10px]">Xem trước thanh màu</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
