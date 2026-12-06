import { useWatch, type UseFormReturn } from 'react-hook-form'
import { CalendarDays, Check, CircleOff, Play, ShieldCheck, Wand2 } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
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
import type { SpecialEffectType } from '@/features/settings/types'
import { SPECIAL_EFFECT_PRESETS, type SettingsFormValues } from './settingsFormSchema'
import { ThemeColorCard, useResolvedThemeHex } from './ThemeColorCard'
import { HolidayPreview } from './HolidayPreview'
import { ImageUploadBox } from '../ImageUploadBox'
import './holiday-studio.css'

export function ThemeEffectsTab({
  form,
  onUploadStateChange,
}: {
  form: UseFormReturn<SettingsFormValues>
  onUploadStateChange?: (busy: boolean) => void
}) {
  const fx = useWatch({ control: form.control, name: 'special_effect' })
  const color = useResolvedThemeHex(form)
  const meta = SPECIAL_EFFECT_PRESETS[fx.effect_type]
  const applyGreeting = () => {
    for (const [field, value] of [
      ['greeting_title_vi', meta.defaultTitleVi],
      ['greeting_title_en', meta.defaultTitleEn],
      ['greeting_message_vi', meta.defaultMessageVi],
      ['greeting_message_en', meta.defaultMessageEn],
    ] as const)
      form.setValue(`special_effect.${field}`, value, { shouldDirty: true, shouldValidate: true })
  }
  const scheduleSummary =
    fx.mode === 'off'
      ? 'Đang tắt trên website. Bạn vẫn có thể chọn và xem thử chủ đề.'
      : fx.mode === 'manual'
        ? 'Sẽ bật ngay sau khi lưu cấu hình.'
        : fx.start_date || fx.end_date
          ? `Lịch Việt Nam (UTC+7): ${fx.start_date || 'Không giới hạn đầu'} → ${fx.end_date || 'Không giới hạn cuối'}.`
          : fx.auto_holiday
            ? 'Tự chọn chủ đề theo lịch ngày lễ Việt Nam.'
            : 'Chọn khoảng ngày hoặc bật nhận diện ngày lễ để lên lịch.'
  return (
    <div className="holiday-studio">
      <header className="holiday-studio-head">
        <div>
          <span className="holiday-eyebrow">APPEARANCE STUDIO / MÙA LỄ HỘI</span>
          <h2>Một điểm chạm, thêm không khí ngày lễ.</h2>
          <p>
            Chọn chủ đề, chăm chút lời chúc và hẹn ngày hiển thị. Tất cả được xem thử trước khi xuất
            hiện trên website.
          </p>
        </div>
        <span className="flex items-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck size={16} /> Nhẹ nhàng · Không âm thanh · Có thể đóng
        </span>
      </header>
      <div className="holiday-studio-layout">
        <div className="holiday-controls">
          <section className="holiday-section" aria-labelledby="holiday-library-title">
            <span className="holiday-eyebrow">01 / CHỌN KHÔNG KHÍ</span>
            <h3 id="holiday-library-title" className="mt-2">
              Bộ sưu tập chủ đề
            </h3>
            <p className="holiday-section-subtitle">
              Minh họa riêng cho từng dịp, đồng bộ trên máy tính và điện thoại.
            </p>
            <div className="holiday-themes">
              {(Object.keys(SPECIAL_EFFECT_PRESETS) as SpecialEffectType[]).map((type) => (
                <button
                  type="button"
                  key={type}
                  className="holiday-theme"
                  aria-pressed={fx.effect_type === type}
                  onClick={() =>
                    form.setValue('special_effect.effect_type', type, { shouldDirty: true })
                  }
                >
                  <img src={`/holiday-art/${type}.svg`} alt="" width="360" height="172" />
                  {fx.effect_type === type && (
                    <span className="holiday-theme-check">
                      <Check size={14} aria-hidden="true" />
                    </span>
                  )}
                  <div>
                    <strong>{SPECIAL_EFFECT_PRESETS[type].label}</strong>
                    <small>{SPECIAL_EFFECT_PRESETS[type].badge}</small>
                  </div>
                </button>
              ))}
            </div>
          </section>
          <section className="holiday-section" aria-labelledby="holiday-decoration-title">
            <span className="holiday-eyebrow">ẢNH THIẾT KẾ THEO CHỦ ĐỀ</span>
            <h3 id="holiday-decoration-title" className="mt-2">
              Ảnh trang trí góc logo
            </h3>
            <p className="holiday-section-subtitle">
              Ảnh riêng cho {meta.label}. Đổi chủ đề để tải ảnh khác; logo trường được giữ nguyên.
            </p>
            <FormField
              control={form.control}
              name={`special_effect.logo_decorations.${fx.effect_type}`}
              render={({ field }) => (
                <FormItem className="mt-4">
                  <ImageUploadBox
                    key={fx.effect_type}
                    label={`Ảnh trang trí ${meta.label}`}
                    uploadLabel="Tải ảnh trang trí"
                    description="Ưu tiên PNG nền trong suốt (tối đa 10 MB). Dùng mặc định để trở về mẫu có sẵn."
                    value={field.value}
                    onChange={field.onChange}
                    onUploadStateChange={onUploadStateChange}
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
            <p className="mt-3 text-xs text-muted-foreground">
              Ảnh chỉ xuất hiện trên website sau khi lưu cấu hình.
            </p>
          </section>
          <section className="holiday-section" aria-labelledby="holiday-mode-title">
            <span className="holiday-eyebrow">02 / CHỌN THỜI ĐIỂM</span>
            <h3 id="holiday-mode-title" className="mt-2">
              Khi nào website có không khí ngày lễ?
            </h3>
            <div className="holiday-mode">
              {(
                [
                  ['off', CircleOff, 'Tạm tắt', 'Chỉ xem thử trong quản trị'],
                  ['manual', Play, 'Bật ngay', 'Áp dụng chủ đề đã chọn sau khi lưu'],
                  [
                    'scheduled',
                    CalendarDays,
                    'Hẹn lịch',
                    'Đặt khoảng ngày hoặc tự chọn theo ngày lễ',
                  ],
                ] as const
              ).map(([mode, Icon, title, description]) => (
                <button
                  type="button"
                  key={mode}
                  aria-pressed={fx.mode === mode}
                  onClick={() =>
                    form.setValue('special_effect.mode', mode, {
                      shouldDirty: true,
                      shouldValidate: true,
                    })
                  }
                >
                  <Icon size={18} className="shrink-0 text-muted-foreground" aria-hidden="true" />
                  <span>
                    <strong>{title}</strong>
                    <small>{description}</small>
                  </span>
                  {fx.mode === mode && (
                    <Check size={16} className="ml-auto shrink-0 text-primary" />
                  )}
                </button>
              ))}
            </div>
            {fx.mode === 'scheduled' && (
              <div className="mt-4 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  {(['start_date', 'end_date'] as const).map((field) => (
                    <FormField
                      key={field}
                      control={form.control}
                      name={`special_effect.${field}`}
                      render={({ field: input }) => (
                        <FormItem>
                          <FormLabel>
                            {field === 'start_date' ? 'Từ ngày' : 'Đến hết ngày'}
                          </FormLabel>
                          <FormControl>
                            <Input
                              type="date"
                              min="2000-01-01"
                              max="2100-12-31"
                              value={input.value || ''}
                              onChange={(e) => input.onChange(e.target.value || null)}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  ))}
                </div>
                <FormField
                  control={form.control}
                  name="special_effect.auto_holiday"
                  render={({ field }) => (
                    <FormItem className="flex items-center justify-between gap-4 rounded-lg border p-3">
                      <div>
                        <FormLabel>Tự nhận diện ngày lễ</FormLabel>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Ngoài lịch đã chọn: Tết, 20/11, Giáng sinh, Quốc khánh. Lời chúc dùng đúng
                          chủ đề tương ứng.
                        </p>
                      </div>
                      <FormControl>
                        <Switch checked={field.value} onCheckedChange={field.onChange} />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Ngày bắt đầu và kết thúc tính theo giờ Việt Nam. Lịch Tết Âm được định nghĩa đến
                  năm 2030; có thể hẹn ngày thủ công cho các năm sau.
                </p>
              </div>
            )}
            <p className="holiday-status mt-4" data-active={fx.mode !== 'off'} role="status">
              <span className="holiday-status-dot" />
              {scheduleSummary}
            </p>
          </section>
          <section className="holiday-section" aria-labelledby="holiday-detail-title">
            <span className="holiday-eyebrow">03 / CHĂM CHÚT TRẢI NGHIỆM</span>
            <h3 id="holiday-detail-title" className="mt-2">
              Lời chúc & chuyển động
            </h3>
            <div className="mt-4 space-y-4">
              <FormField
                control={form.control}
                name="special_effect.intensity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Mật độ chuyển động</FormLabel>
                    <FormControl>
                      <select
                        {...field}
                        className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                      >
                        <option value="subtle">Tinh tế — khuyên dùng</option>
                        <option value="normal">Rộn ràng — nhiều chi tiết hơn</option>
                      </select>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {(
                [
                  [
                    'home_only',
                    'Chỉ hiển thị ở trang chủ',
                    'Giữ các trang đọc tin tập trung vào nội dung.',
                  ],
                  [
                    'show_greeting_banner',
                    'Hiển thị lời chúc',
                    'Lời chúc chạy ngang, dừng khi di chuột hoặc chọn. Noel có cây thông ở góc logo và tuyết rơi.',
                  ],
                ] as const
              ).map(([name, label, help]) => (
                <FormField
                  key={name}
                  control={form.control}
                  name={`special_effect.${name}`}
                  render={({ field }) => (
                    <FormItem className="flex items-center justify-between gap-4 border-t pt-4">
                      <div>
                        <FormLabel>{label}</FormLabel>
                        <p className="mt-1 text-xs text-muted-foreground">{help}</p>
                      </div>
                      <FormControl>
                        <Switch checked={field.value} onCheckedChange={field.onChange} />
                      </FormControl>
                    </FormItem>
                  )}
                />
              ))}
              {fx.show_greeting_banner && (
                <div className="space-y-4 border-t pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-muted-foreground">
                      Để trống để dùng lời chúc của chủ đề.
                    </p>
                    <Button type="button" variant="outline" size="sm" onClick={applyGreeting}>
                      <Wand2 size={14} className="mr-2" />
                      Điền lời chúc mẫu
                    </Button>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {(['vi', 'en'] as const).map((lang) => (
                      <div key={lang} className="space-y-3">
                        <span className="holiday-eyebrow">
                          {lang === 'vi' ? 'TIẾNG VIỆT' : 'ENGLISH'}
                        </span>
                        <FormField
                          control={form.control}
                          name={`special_effect.greeting_title_${lang}`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>{lang === 'vi' ? 'Tiêu đề' : 'Title'}</FormLabel>
                              <FormControl>
                                <Input
                                  {...field}
                                  maxLength={200}
                                  placeholder={
                                    lang === 'vi' ? meta.defaultTitleVi : meta.defaultTitleEn
                                  }
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`special_effect.greeting_message_${lang}`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>{lang === 'vi' ? 'Lời chúc' : 'Message'}</FormLabel>
                              <FormControl>
                                <Textarea
                                  {...field}
                                  maxLength={500}
                                  rows={4}
                                  placeholder={
                                    lang === 'vi' ? meta.defaultMessageVi : meta.defaultMessageEn
                                  }
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
        <HolidayPreview effect={fx} color={color} />
      </div>
      <ThemeColorCard form={form} />
    </div>
  )
}
