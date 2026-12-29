import type { Control, FieldValues } from 'react-hook-form'
import { Eye, Languages, Target } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { FormControl, FormField, FormItem, FormMessage } from '@/shared/components/ui/form'
import { Label } from '@/shared/components/ui/label'
import { CmsEditor } from '@/shared/components/CmsEditor'

const FIELDS = [
  { key: 'mission', label: 'Sứ mệnh', Icon: Target },
  { key: 'vision', label: 'Tầm nhìn', Icon: Eye },
] as const

interface DepartmentMissionFieldsProps {
  control: Control<FieldValues>
  lang: 'vi' | 'en'
  onTranslate: (fieldVi: string, fieldEn: string, context: string, label: string) => void
}

/** Hai ô chỉ dành cho Ban giám hiệu; các đơn vị khác chỉ có bài giới thiệu. */
export function DepartmentMissionFields({ control, lang, onTranslate }: DepartmentMissionFieldsProps) {
  return FIELDS.map(({ key, label, Icon }) => (
    <div key={key} className="space-y-2">
      <div className="flex items-center justify-between">
        <Label className="text-xs font-semibold flex items-center gap-1.5">
          <Icon className="h-3.5 w-3.5 text-primary/70" />
          {label} ({lang.toUpperCase()})
        </Label>
        {lang === 'vi' && (
          <Button
            type="button" variant="ghost" size="sm"
            className="h-6 text-[11px] px-2 text-primary cursor-pointer"
            onClick={() => onTranslate(`translations.vi.${key}`, `translations.en.${key}`, `department_${key}`, label.toLowerCase())}
          >
            <Languages className="h-3 w-3 mr-1" /> Dịch sang EN
          </Button>
        )}
      </div>
      <FormField
        control={control}
        name={`translations.${lang}.${key}`}
        render={({ field }) => (
          <FormItem>
            <FormControl>
              <CmsEditor
                value={field.value || ''}
                onChange={field.onChange}
                placeholder={`Nhập ${label.toLowerCase()} của Trường...`}
                minHeight={120}
                maxHeight={300}
              />
            </FormControl>
            <FormMessage className="text-[11px]" />
          </FormItem>
        )}
      />
    </div>
  ))
}
