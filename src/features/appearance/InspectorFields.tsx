import { useId, useState } from 'react'
import { Field } from '@/features/settings/builder/BuilderFields'
import { Input } from '@/shared/components/ui/input'
import { Switch } from '@/shared/components/ui/switch'
import { isChromeUrl } from './schema'

export function UrlField({
  label,
  value,
  onChange,
  maxLength = 500,
  image = false,
  inheritedValue = '',
}: {
  label: string
  value: string
  onChange: (value: string) => void
  maxLength?: number
  image?: boolean
  inheritedValue?: string
}) {
  const id = useId()
  const [editing, setEditing] = useState(false)
  const invalid = !isChromeUrl(value, image) || value.length > maxLength
  return (
    <Field label={label}>
      <Input
        value={value || (editing ? '' : inheritedValue)}
        maxLength={maxLength}
        aria-invalid={invalid}
        aria-describedby={invalid ? id : undefined}
        onBlur={() => setEditing(false)}
        onChange={(event) => {
          setEditing(true)
          onChange(event.target.value)
        }}
      />
      {invalid && (
        <span id={id} className="text-xs text-destructive">
          Nhập đường dẫn hợp lệ, không có khoảng trắng hoặc dấu ngoặc vuông.
        </span>
      )}
    </Field>
  )
}

export function Toggle({
  label,
  value,
  onChange,
}: {
  label: string
  value: boolean
  onChange: (value: boolean) => void
}) {
  const id = useId()
  return (
    <div className="flex min-h-8 items-center justify-between gap-3 text-sm">
      <label htmlFor={id} className="flex-1 py-1">
        {label}
      </label>
      <Switch id={id} aria-label={label} checked={value} onCheckedChange={onChange} />
    </div>
  )
}
