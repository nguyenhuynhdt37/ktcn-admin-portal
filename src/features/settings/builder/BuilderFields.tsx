import { useState, type ReactNode } from 'react'
import { Input } from '@/shared/components/ui/input'

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="builder-field">
      <span>{label}</span>
      {children}
    </label>
  )
}

export function NumberField({
  label,
  value,
  min = 0,
  max = 120,
  onChange,
}: {
  label: string
  value: number
  min?: number
  max?: number
  onChange: (value: number) => void
}) {
  return (
    <Field label={`${label}: ${value}`}>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </Field>
  )
}

export function ColorField({
  label,
  value,
  onChange,
  inheritedColor = '#ffffff',
  showHex = false,
}: {
  label: string
  value: string | null
  onChange: (value: string | null) => void
  inheritedColor?: string
  showHex?: boolean
}) {
  const [hexInput, setHexInput] = useState<string | null>(null)
  const currentColor = value || inheritedColor
  const picker = (
    <div className="builder-color">
      <label>
        <input
          type="color"
          aria-label={label}
          value={currentColor}
          onChange={(event) => {
            setHexInput(null)
            onChange(event.target.value)
          }}
        />
        <span>{label}</span>
      </label>
      <button
        type="button"
        onClick={() => onChange(null)}
        disabled={!value}
        aria-label={`Kế thừa ${label.toLowerCase()}`}
      >
        {value || 'Kế thừa'}
      </button>
    </div>
  )
  if (!showHex) return picker
  return (
    <div className="flex flex-col gap-1.5">
      {picker}
      <Input
        aria-label={`Mã hex ${label.toLowerCase()}`}
        className="h-8 font-mono"
        maxLength={7}
        placeholder={inheritedColor}
        value={hexInput ?? currentColor}
        onChange={(event) => {
          const next = event.target.value
          setHexInput(next)
          if (/^#[\da-f]{6}$/i.test(next)) onChange(next)
        }}
        onBlur={() => setHexInput(null)}
      />
    </div>
  )
}

export function TextField({
  label,
  value,
  onChange,
  multiline = false,
  maxLength = 255,
  inheritedValue = '',
}: {
  label: string
  value: string
  onChange: (value: string) => void
  multiline?: boolean
  maxLength?: number
  inheritedValue?: string
}) {
  const [editing, setEditing] = useState(false)
  const change = (next: string) => {
    setEditing(true)
    onChange(next)
  }
  const displayedValue = value || (editing ? '' : inheritedValue)
  return (
    <Field label={label}>
      {multiline ? (
        <textarea
          rows={5}
          maxLength={maxLength}
          value={displayedValue}
          onChange={(event) => change(event.target.value)}
          onBlur={() => setEditing(false)}
        />
      ) : (
        <Input
          maxLength={maxLength}
          value={displayedValue}
          onChange={(event) => change(event.target.value)}
          onBlur={() => setEditing(false)}
        />
      )}
      {!value && inheritedValue && !editing && (
        <span className="text-xs text-muted-foreground">Đang dùng giá trị mặc định</span>
      )}
    </Field>
  )
}
