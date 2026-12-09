import { useRef, useState } from 'react'
import { Loader2, Trash2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/shared/components/ui/button'
import { getMediaUrl } from '@/features/articles/utils/media'
import { settingService } from '@/features/settings/services/settingService'
import { validateImageFile } from '@/shared/utils/security'

interface ImageUploadBoxProps {
  label: string
  description?: string
  uploadLabel?: string
  value: string | null | undefined
  inheritedValue?: string
  onChange: (key: string | null) => void
  disabled?: boolean
  onUploadStateChange?: (busy: boolean) => void
}

export function ImageUploadBox({
  label,
  description,
  uploadLabel = 'Nhấn để tải ảnh lên',
  value,
  inheritedValue,
  onChange,
  disabled,
  onUploadStateChange,
}: ImageUploadBoxProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [localPreview, setLocalPreview] = useState<string | null>(null)

  const previewUrl = localPreview || getMediaUrl(value || inheritedValue)

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const error = validateImageFile(file, { maxSizeMb: 10, allowSvg: true })
    if (error) {
      toast.error(error)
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

  const handleClear = () => {
    onChange(null)
    setLocalPreview(null)
    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <div className="flex flex-col gap-2.5 p-4 border rounded-xl bg-muted/20">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-foreground">{label}</p>
          {description && <p className="text-[11px] text-muted-foreground mt-0.5">{description}</p>}
        </div>
        {value && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleClear}
            disabled={uploading || disabled}
            className="h-7 text-[11px] text-destructive hover:bg-destructive/10 px-2 cursor-pointer shrink-0"
          >
            <Trash2 className="h-3.5 w-3.5 mr-1" />
            Dùng mặc định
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
        className={`relative h-32 w-full rounded-lg border-2 border-dashed flex items-center justify-center overflow-hidden bg-white dark:bg-slate-950 transition-colors ${
          previewUrl ? 'border-border border-solid' : 'border-slate-300 hover:border-primary/50'
        } ${uploading || disabled ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'}`}
      >
        {previewUrl ? (
          <img src={previewUrl} alt={label} className="max-h-24 max-w-[90%] object-contain" />
        ) : (
          <div className="flex flex-col items-center gap-1.5 text-muted-foreground text-center p-3">
            <Upload className="h-5 w-5 text-primary/70" />
            <span className="text-xs font-medium text-foreground">{uploadLabel}</span>
            <span className="text-[10px]">PNG, JPG, WebP hoặc SVG nền trong suốt</span>
          </div>
        )}

        {uploading && (
          <div className="absolute inset-0 bg-background/80 flex items-center justify-center gap-2 text-xs font-medium">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
            <span>Đang tải lên...</span>
          </div>
        )}
      </button>
    </div>
  )
}
