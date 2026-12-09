import { useState, type ReactNode } from 'react'
import { RotateCcw } from 'lucide-react'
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
  inheritedColor,
  showHex = false,
}: {
  label: string
  value: string | null
  onChange: (value: string | null) => void
  inheritedColor?: string
  showHex?: boolean
}) {
  const [hexInput, setHexInput] = useState<string | null>(null)
  const picker = (
    <input
      type="color"
      aria-label={label}
      value={value ?? inheritedColor ?? '#ffffff'}
      onChange={(event) => {
        setHexInput(null)
        onChange(event.target.value)
      }}
    />
  )
  const reset = () => {
    setHexInput(null)
    onChange(null)
  }
  const resetLabel = `Kế thừa ${label.toLowerCase()}`
  if (!showHex)
    return (
      <div className="builder-color">
        <label>
          {picker}
          <span>{label}</span>
        </label>
        <button type="button" onClick={reset} disabled={!value} aria-label={resetLabel}>
          {value || 'Kế thừa'}
        </button>
      </div>
    )
  return (
    <div className="flex flex-col gap-1.5 text-sm">
      <div className="flex items-center justify-between gap-2">
        <span>{label}</span>
        {value === null && <span className="text-xs text-muted-foreground">Kế thừa</span>}
      </div>
      <div className="builder-color-hex">
        {picker}
        <Input
          aria-label={`Mã hex ${label.toLowerCase()}`}
          className="h-9 min-w-0 font-mono"
          maxLength={7}
          placeholder="#RRGGBB"
          value={hexInput ?? value ?? inheritedColor ?? ''}
          onChange={(event) => {
            const next = event.target.value
            setHexInput(next)
            if (/^#[\da-f]{6}$/i.test(next)) onChange(next)
          }}
          onBlur={() => setHexInput(null)}
        />
        <button
          type="button"
          onClick={reset}
          disabled={!value}
          aria-label={resetLabel}
          title={resetLabel}
        >
          <RotateCcw aria-hidden="true" className="size-3.5" />
        </button>
      </div>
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
