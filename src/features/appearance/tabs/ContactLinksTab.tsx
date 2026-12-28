import { useFieldArray, type UseFormReturn } from 'react-hook-form'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/components/ui/card'
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/shared/components/ui/form'
import { Input } from '@/shared/components/ui/input'
import { Switch } from '@/shared/components/ui/switch'
import { siteInfoSectionId } from '../site-info'
import { SHORTCUT_ICON_OPTIONS, type SettingsFormValues } from './settingsFormSchema'

function LinkListEditor({
  title,
  description,
  fieldName,
  control,
}: {
  title: string
  description: string
  fieldName: 'quick_links' | 'external_links' | 'home_shortcuts'
  control: UseFormReturn<SettingsFormValues>['control']
}) {
  const { fields, append, remove, swap } = useFieldArray({ control, name: fieldName })

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0 pb-3">
        <div className="space-y-1.5">
          <CardTitle className="text-base">{title}</CardTitle>
          <CardDescription className="text-xs">{description}</CardDescription>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            const blank = {
              label_vi: '',
              label_en: '',
              href: '',
              open_in_new_tab: fieldName === 'external_links',
            }
            if (fieldName === 'home_shortcuts') {
              ;(append as (value: typeof blank & { icon: string }) => void)({
                ...blank,
                icon: 'link',
              })
            } else {
              append(blank)
            }
          }}
          className="h-8 text-xs cursor-pointer shrink-0"
        >
          <Plus className="mr-1 h-3.5 w-3.5" />
          Thêm liên kết
        </Button>
      </CardHeader>
      <CardContent className="space-y-2.5">
        {fields.length === 0 ? (
          <p className="rounded-lg border border-dashed py-4 text-center text-xs text-muted-foreground">
            Chưa có liên kết nào.
          </p>
        ) : (
          fields.map((item, index) => (
            <div
              key={item.id}
              className="grid grid-cols-1 items-start gap-2.5 rounded-lg border bg-muted/15 p-3 md:grid-cols-12"
            >
              <FormField
                control={control}
                name={`${fieldName}.${index}.label_vi`}
                render={({ field }) => (
                  <FormItem className="md:col-span-3">
                    <FormLabel className="text-[11px]">Tên (VI)</FormLabel>
                    <FormControl>
                      <Input placeholder="Liên hệ" className="h-8 bg-background text-xs" {...field} />
                    </FormControl>
                    <FormMessage className="text-[11px]" />
                  </FormItem>
                )}
              />
              <FormField
                control={control}
                name={`${fieldName}.${index}.label_en`}
                render={({ field }) => (
                  <FormItem className="md:col-span-3">
                    <FormLabel className="text-[11px]">Tên (EN)</FormLabel>
                    <FormControl>
                      <Input placeholder="Contact" className="h-8 bg-background text-xs" {...field} />
                    </FormControl>
                    <FormMessage className="text-[11px]" />
                  </FormItem>
                )}
              />
              <FormField
                control={control}
                name={`${fieldName}.${index}.href`}
                render={({ field }) => (
                  <FormItem className="md:col-span-4">
                    <FormLabel className="text-[11px]">Đường dẫn</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="/tu-van-tuyen-sinh hoặc https://..."
                        className="h-8 bg-background font-mono text-xs"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="text-[11px]" />
                  </FormItem>
                )}
              />
              {fieldName === 'home_shortcuts' && (
                <FormField
                  control={control}
                  name={`home_shortcuts.${index}.icon`}
                  render={({ field }) => (
                    <FormItem className="md:col-span-6">
                      <FormLabel className="text-[11px]">Biểu tượng</FormLabel>
                      <FormControl>
                        <select
                          className="h-8 w-full rounded-md border bg-background px-2 text-xs"
                          {...field}
                        >
                          {SHORTCUT_ICON_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </FormControl>
                    </FormItem>
                  )}
                />
              )}
              <div
                className={`${
                  fieldName === 'home_shortcuts' ? 'md:col-span-6' : 'md:col-span-2'
                } flex items-center justify-end gap-1 pt-5`}
              >
                <FormField
                  control={control}
                  name={`${fieldName}.${index}.open_in_new_tab`}
                  render={({ field }) => (
                    <FormItem className="mr-1 flex items-center gap-1.5 space-y-0">
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          className="scale-75 cursor-pointer"
                        />
                      </FormControl>
                      <span className="whitespace-nowrap text-[11px] text-muted-foreground">
                        Tab mới
                      </span>
                    </FormItem>
                  )}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={index === 0}
                  onClick={() => swap(index, index - 1)}
                  className="h-7 w-7 cursor-pointer"
                  title="Lên"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={index === fields.length - 1}
                  onClick={() => swap(index, index + 1)}
                  className="h-7 w-7 cursor-pointer"
                  title="Xuống"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => remove(index)}
                  className="h-7 w-7 text-destructive hover:bg-destructive/10 cursor-pointer"
                  title="Xóa"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  )
}

export function ContactLinksTab({ form }: { form: UseFormReturn<SettingsFormValues> }) {
  return (
    <div className="space-y-6">
      <Card id={siteInfoSectionId('contact')} className="scroll-mt-20">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Địa chỉ & Thông tin liên hệ</CardTitle>
          <CardDescription className="text-xs">
            Hiện ở khối Liên hệ và khối Mạng xã hội, đầu trang và chân trang. Trợ lý ảo cũng trả lời
            theo thông tin này.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {(
            [
              ['address_vi', 'Địa chỉ (Tiếng Việt)', false],
              ['address_en', 'Địa chỉ (English)', false],
              ['phone', 'Số điện thoại', true],
              ['email', 'Email liên hệ', true],
              ['website', 'Tên miền / Website', true],
              ['facebook_url', 'Facebook Fanpage URL', true],
              ['responsible_officer_vi', 'Người chịu trách nhiệm nội dung (VI) — chỉ trợ lý ảo dùng', false],
              ['responsible_officer_en', 'Người chịu trách nhiệm nội dung (EN) — chỉ trợ lý ảo dùng', false],
            ] as const
          ).map(([name, label, mono]) => (
            <FormField
              key={name}
              control={form.control}
              name={name}
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-semibold">{label}</FormLabel>
                  <FormControl>
                    <Input className={`h-9 text-xs ${mono ? 'font-mono' : ''}`} {...field} />
                  </FormControl>
                  <FormMessage className="text-[11px]" />
                </FormItem>
              )}
            />
          ))}
        </CardContent>
      </Card>

      <LinkListEditor
        title="Lối tắt trang chủ"
        description="Hiện thành dãy nút trên trang chủ, tối đa 12 nút."
        fieldName="home_shortcuts"
        control={form.control}
      />

      <div id={siteInfoSectionId('links')} className="scroll-mt-20 space-y-6">
        <LinkListEditor
          title="Liên kết nhanh"
          description="Cột Liên kết ở chân trang mặc định gộp danh sách này với Liên kết ngoài và chỉ hiện 2 liên kết đầu, Liên kết nhanh đứng trước. Trường Đại học Vinh luôn có sẵn."
          fieldName="quick_links"
          control={form.control}
        />

        <LinkListEditor
          title="Liên kết ngoài"
          description="Muốn hiện hết, vào tab Header & Footer, thêm khối Danh sách liên kết và chọn nguồn Liên kết ngoài."
          fieldName="external_links"
          control={form.control}
        />
      </div>

      <Card id={siteInfoSectionId('copyright')} className="scroll-mt-20">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            Dòng bản quyền (Hỗ trợ biến <code className="rounded bg-muted px-1 font-mono text-xs">{'{year}'}</code>)
          </CardTitle>
          <CardDescription className="text-xs">
            Hiện ở khối Bản quyền cuối trang. {'{year}'} tự thay bằng năm hiện tại.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {(
            [
              ['copyright_vi', 'Dòng bản quyền (Tiếng Việt)', false],
              ['copyright_en', 'Dòng bản quyền (English)', false],
            ] as const
          ).map(([name, label, mono]) => (
            <FormField
              key={name}
              control={form.control}
              name={name}
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-semibold">{label}</FormLabel>
                  <FormControl>
                    <Input className={`h-9 text-xs ${mono ? 'font-mono' : ''}`} {...field} />
                  </FormControl>
                  <FormMessage className="text-[11px]" />
                </FormItem>
              )}
            />
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
