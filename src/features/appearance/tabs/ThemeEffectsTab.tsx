import { useState } from 'react'
import { useWatch, type UseFormReturn } from 'react-hook-form'
import { Eye, Sparkles, Wand2, X } from 'lucide-react'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card'
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/shared/components/ui/form'
import { Input } from '@/shared/components/ui/input'
import { Switch } from '@/shared/components/ui/switch'
import { Textarea } from '@/shared/components/ui/textarea'
import { cn } from '@/lib/utils'
import type { SpecialEffectType } from '@/features/settings/types'
import { SPECIAL_EFFECT_PRESETS, type SettingsFormValues } from './settingsFormSchema'
import { ThemeColorCard, useResolvedThemeHex } from './ThemeColorCard'

export function ThemeEffectsTab({ form }: { form: UseFormReturn<SettingsFormValues> }) {
  const [previewOpen, setPreviewOpen] = useState(false)
  const fx = useWatch({ control: form.control, name: 'special_effect' })
  const activeHex = useResolvedThemeHex(form)
  const effectMeta = SPECIAL_EFFECT_PRESETS[fx.effect_type]

  const applySampleGreeting = (type: SpecialEffectType) => {
    const sample = SPECIAL_EFFECT_PRESETS[type]
    form.setValue('special_effect.greeting_title_vi', sample.defaultTitleVi, { shouldDirty: true })
    form.setValue('special_effect.greeting_title_en', sample.defaultTitleEn, { shouldDirty: true })
    form.setValue('special_effect.greeting_message_vi', sample.defaultMessageVi, {
      shouldDirty: true,
    })
    form.setValue('special_effect.greeting_message_en', sample.defaultMessageEn, {
      shouldDirty: true,
    })
  }

  return (
    <div className="space-y-6">
      <ThemeColorCard form={form} />

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4.5 w-4.5 text-primary" />
              Hiệu ứng ngày lễ & Sự kiện đặc biệt
            </CardTitle>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPreviewOpen((prev) => !prev)}
              className="h-8 gap-1.5 text-xs cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5" />
              {previewOpen ? 'Ẩn xem thử' : 'Xem thử nhanh'}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {(
              [
                ['off', 'Tắt hiệu ứng', 'Không hiển thị trên trang khách'],
                ['manual', 'Bật ngay (Thủ công)', 'Hiển thị tức thì dịp lễ đang chọn'],
                ['scheduled', 'Hẹn lịch / Tự động', 'Tự bật theo khoảng ngày hoặc lịch lễ'],
              ] as const
            ).map(([modeValue, title, subtitle]) => (
              <button
                key={modeValue}
                type="button"
                onClick={() =>
                  form.setValue('special_effect.mode', modeValue, { shouldDirty: true })
                }
                className={cn(
                  'rounded-xl border p-3 text-left transition-all cursor-pointer',
                  fx.mode === modeValue
                    ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                    : 'hover:bg-muted/30'
                )}
              >
                <p className="text-xs font-semibold text-foreground">{title}</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">{subtitle}</p>
              </button>
            ))}
          </div>

          {fx.mode !== 'off' && (
            <>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {(Object.keys(SPECIAL_EFFECT_PRESETS) as SpecialEffectType[]).map((type) => {
                  const item = SPECIAL_EFFECT_PRESETS[type]
                  const selected = fx.effect_type === type
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() =>
                        form.setValue('special_effect.effect_type', type, { shouldDirty: true })
                      }
                      className={cn(
                        'flex flex-col gap-1.5 rounded-xl border p-3.5 text-left transition-all cursor-pointer',
                        selected
                          ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                          : 'hover:bg-muted/30'
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-foreground">{item.label}</span>
                        <Badge variant="secondary" className="text-[10px]">
                          {item.badge}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-muted-foreground">{item.summary}</p>
                    </button>
                  )
                })}
              </div>

              {fx.mode === 'scheduled' && (
                <div className="grid gap-4 rounded-xl border bg-muted/20 p-4 sm:grid-cols-3">
                  <FormField
                    control={form.control}
                    name="special_effect.start_date"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-semibold">Từ ngày</FormLabel>
                        <FormControl>
                          <Input
                            type="date"
                            value={field.value || ''}
                            onChange={(e) => field.onChange(e.target.value || null)}
                            className="h-9 bg-background text-xs"
                          />
                        </FormControl>
                        <FormMessage className="text-[10px]" />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="special_effect.end_date"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-semibold">Đến ngày</FormLabel>
                        <FormControl>
                          <Input
                            type="date"
                            value={field.value || ''}
                            onChange={(e) => field.onChange(e.target.value || null)}
                            className="h-9 bg-background text-xs"
                          />
                        </FormControl>
                        <FormMessage className="text-[10px]" />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="special_effect.auto_holiday"
                    render={({ field }) => (
                      <FormItem className="flex items-center justify-between rounded-lg border bg-background px-3 py-2">
                        <div>
                          <FormLabel className="text-xs font-semibold">Tự nhận diện lễ</FormLabel>
                          <p className="text-[10px] text-muted-foreground">
                            Tết Dương/Âm, 20/11, Noel, 2/9
                          </p>
                        </div>
                        <FormControl>
                          <Switch checked={field.value} onCheckedChange={field.onChange} />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-3">
                <FormField
                  control={form.control}
                  name="special_effect.intensity"
                  render={({ field }) => (
                    <FormItem className="rounded-lg border p-3">
                      <FormLabel className="text-xs font-semibold">Mật độ hiệu ứng</FormLabel>
                      <FormControl>
                        <select
                          value={field.value}
                          onChange={(e) => field.onChange(e.target.value)}
                          className="mt-1 h-8 w-full rounded border bg-background px-2 text-xs"
                        >
                          <option value="subtle">Tinh tế (Khuyên dùng)</option>
                          <option value="normal">Vừa phải</option>
                        </select>
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="special_effect.home_only"
                  render={({ field }) => (
                    <FormItem className="flex items-center justify-between rounded-lg border p-3">
                      <div>
                        <FormLabel className="text-xs font-semibold">Chỉ hiện ở Trang chủ</FormLabel>
                        <p className="text-[10px] text-muted-foreground">Tắt ở các trang đọc tin</p>
                      </div>
                      <FormControl>
                        <Switch checked={field.value} onCheckedChange={field.onChange} />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="special_effect.show_greeting_banner"
                  render={({ field }) => (
                    <FormItem className="flex items-center justify-between rounded-lg border p-3">
                      <div>
                        <FormLabel className="text-xs font-semibold">Hiện dải lời chúc</FormLabel>
                        <p className="text-[10px] text-muted-foreground">Có nút × để khách đóng</p>
                      </div>
                      <FormControl>
                        <Switch checked={field.value} onCheckedChange={field.onChange} />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>

              {fx.show_greeting_banner && (
                <div className="space-y-3 rounded-xl border bg-muted/15 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold">
                      Nội dung lời chúc (Để trống sẽ dùng mẫu chuẩn)
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => applySampleGreeting(fx.effect_type)}
                      className="h-7 gap-1 text-xs text-primary cursor-pointer"
                    >
                      <Wand2 className="h-3.5 w-3.5" />
                      Điền câu chúc mẫu
                    </Button>
                  </div>
                  <div className="grid gap-3 md:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="special_effect.greeting_title_vi"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs">Tiêu đề (Tiếng Việt)</FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              placeholder={effectMeta.defaultTitleVi}
                              className="h-8 bg-background text-xs"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="special_effect.greeting_title_en"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs">Title (English)</FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              placeholder={effectMeta.defaultTitleEn}
                              className="h-8 bg-background text-xs"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="special_effect.greeting_message_vi"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs">Lời chúc (Tiếng Việt)</FormLabel>
                          <FormControl>
                            <Textarea
                              {...field}
                              rows={2}
                              placeholder={effectMeta.defaultMessageVi}
                              className="resize-none bg-background text-xs"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="special_effect.greeting_message_en"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs">Message (English)</FormLabel>
                          <FormControl>
                            <Textarea
                              {...field}
                              rows={2}
                              placeholder={effectMeta.defaultMessageEn}
                              className="resize-none bg-background text-xs"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              )}
            </>
          )}

          {previewOpen && (
            <div className="relative overflow-hidden rounded-xl border shadow-sm">
              <div
                className="flex items-start justify-between gap-3 px-4 py-3 text-white"
                style={{ backgroundColor: activeHex }}
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <Badge className="border-0 bg-white/20 text-[10px] text-white hover:bg-white/25">
                      {effectMeta.badge}
                    </Badge>
                    <span className="text-xs font-bold">
                      {fx.greeting_title_vi.trim() || effectMeta.defaultTitleVi}
                    </span>
                  </div>
                  <p className="text-xs text-white/90">
                    {fx.greeting_message_vi.trim() || effectMeta.defaultMessageVi}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewOpen(false)}
                  className="rounded p-1 hover:bg-white/15 cursor-pointer"
                  aria-label="Đóng xem thử"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
