import { useRef, useState } from 'react'
import { useWatch, type UseFormReturn } from 'react-hook-form'
import { Loader2, Trash2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { getMediaUrl } from '@/features/articles/utils/media'
import { settingService } from '@/features/settings/services/settingService'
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
import { siteInfoSectionId } from '../site-info'
import type { SettingsFormValues } from './settingsFormSchema'

interface ImageUploadBoxProps {
  label: string
  hint: string
  value: string | null | undefined
  onChange: (key: string | null) => void
  disabled?: boolean
  onUploadStateChange?: (busy: boolean) => void
}

function ImageUploadBox({
  label,
  hint,
  value,
  onChange,
  disabled,
  onUploadStateChange,
}: ImageUploadBoxProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [localPreview, setLocalPreview] = useState<string | null>(null)

  const previewUrl = localPreview || (value ? getMediaUrl(value) : '')

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/') || file.size > 10 * 1024 * 1024) {
      toast.error('Chọn ảnh có dung lượng tối đa 10 MB.')
      e.target.value = ''
      return
    }

    setUploading(true)
    onUploadStateChange?.(true)
    const objectUrl = URL.createObjectURL(file)
    setLocalPreview(objectUrl)
    try {
      const res = await settingService.uploadImage(file)
      onChange(res.object_key)
      toast.success(`Đã tải lên ${label.toLowerCase()}`)
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error
          ?.message || 'Không thể tải ảnh lên.'
      toast.error(message)
      setLocalPreview(null)
    } finally {
      setUploading(false)
      setLocalPreview(null)
      URL.revokeObjectURL(objectUrl)
      e.target.value = ''
      onUploadStateChange?.(false)
    }
  }

  return (
    <div className="flex flex-col gap-2.5 rounded-xl border bg-muted/20 p-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-foreground">{label}</p>
          <p className="text-[11px] text-muted-foreground">{hint}</p>
        </div>
        {previewUrl && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              onChange(null)
              setLocalPreview(null)
              if (inputRef.current) inputRef.current.value = ''
            }}
            disabled={uploading || disabled}
            className="h-7 px-2 text-[11px] text-destructive hover:bg-destructive/10 cursor-pointer shrink-0"
          >
            <Trash2 className="mr-1 h-3.5 w-3.5" />
            Mặc định
          </Button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        disabled={uploading || disabled}
        className="hidden"
      />

      <button
        type="button"
        aria-label={`Tải lên ${label.toLowerCase()}`}
        disabled={uploading || disabled}
        onClick={() => !uploading && !disabled && inputRef.current?.click()}
        className={`relative flex h-32 w-full items-center justify-center overflow-hidden rounded-lg border-2 border-dashed bg-white dark:bg-slate-950 transition-colors ${
          previewUrl ? 'border-solid border-border' : 'border-slate-300 hover:border-primary/50'
        } ${uploading || disabled ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'}`}
      >
        {previewUrl ? (
          <img src={previewUrl} alt={label} className="max-h-24 max-w-[90%] object-contain" />
        ) : (
          <div className="flex flex-col items-center gap-1 p-3 text-center text-muted-foreground">
            <Upload className="h-5 w-5 text-primary/70" />
            <span className="text-xs font-medium text-foreground">Tải ảnh lên</span>
            <span className="text-[10px]">PNG, WebP, JPG, SVG (≤ 10 MB)</span>
          </div>
        )}
        {uploading && (
          <div className="absolute inset-0 flex items-center justify-center gap-2 bg-background/80 text-xs font-medium">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
            <span>Đang tải lên...</span>
          </div>
        )}
      </button>
    </div>
  )
}

export function BrandingTab({
  form,
  disabled,
  onUploadStateChange,
}: {
  form: UseFormReturn<SettingsFormValues>
  disabled?: boolean
  onUploadStateChange?: (busy: boolean) => void
}) {
  const headerLogoKey = useWatch({ control: form.control, name: 'header_logo_object_key' })
  const footerLogoKey = useWatch({ control: form.control, name: 'footer_logo_object_key' })

  return (
    <div id={siteInfoSectionId('brand')} className="scroll-mt-20 space-y-6">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Logo</CardTitle>
          <CardDescription className="text-xs">
            Hiện ở khối Thương hiệu và khối Logo. Cỡ logo chỉnh trong khối, thẻ Hiển thị.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <ImageUploadBox
            label="Logo chính (Header)"
            hint="Khối Thương hiệu, và khối Logo ở đầu trang"
            value={headerLogoKey}
            onChange={(key) =>
              form.setValue('header_logo_object_key', key, { shouldDirty: true })
            }
            onUploadStateChange={onUploadStateChange}
            disabled={disabled}
          />
          <ImageUploadBox
            label="Logo chân trang (Footer)"
            hint="Chỉ hiện khi chân trang có khối Logo. Trống = biểu trưng mặc định"
            value={footerLogoKey}
            onChange={(key) =>
              form.setValue('footer_logo_object_key', key, { shouldDirty: true })
            }
            onUploadStateChange={onUploadStateChange}
            disabled={disabled}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Tên đơn vị & Mô tả Logo (Alt Text)</CardTitle>
          <CardDescription className="text-xs">
            Tên hiện ở khối Thương hiệu, khối Liên hệ và trang chủ. Mô tả logo dùng cho trình đọc màn
            hình, không hiện thành chữ.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {(
            [
              ['college_name_vi', 'Tên đơn vị (Tiếng Việt)'],
              ['college_name_en', 'Tên đơn vị (English)'],
              ['logo_alt_vi', 'Alt Text Logo (Tiếng Việt)'],
              ['logo_alt_en', 'Alt Text Logo (English)'],
            ] as const
          ).map(([name, label]) => (
            <FormField
              key={name}
              control={form.control}
              name={name}
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-semibold">{label}</FormLabel>
                  <FormControl>
                    <Input className="h-9 text-xs" {...field} />
                  </FormControl>
                  <FormMessage className="text-[10px]" />
                </FormItem>
              )}
            />
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
