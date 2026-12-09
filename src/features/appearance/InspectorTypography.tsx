import { ColorField, Field } from '@/features/settings/builder/BuilderFields'
import { Input } from '@/shared/components/ui/input'
import type { ChromeBlock } from './types'

export function NumberInput({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string
  value: number | null
  min: number
  max: number
  onChange: (value: number | null) => void
}) {
  const invalid = value !== null && (!Number.isInteger(value) || value < min || value > max)
  return (
    <Field label={label}>
      <Input
        type="number"
        min={min}
        max={max}
        step={1}
        aria-invalid={invalid}
        placeholder="Kế thừa"
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}
      />
      {invalid && (
        <span className="text-xs text-destructive">
          Nhập số nguyên từ {min} đến {max}, hoặc để trống để kế thừa.
        </span>
      )}
    </Field>
  )
}

type FontFamily = ChromeBlock['font_family']

function FontField({ label, value, onChange }: {
  label: string
  value: FontFamily
  onChange: (value: FontFamily) => void
}) {
  return (
    <Field label={label}>
      <select value={value ?? ''} onChange={(event) => onChange((event.target.value || null) as FontFamily)}>
        <option value="">Kế thừa</option>
        <option value="inter">Inter</option>
        <option value="manrope">Manrope</option>
        <option value="jetbrains_mono">JetBrains Mono</option>
      </select>
    </Field>
  )
}

export function BlockTypography({ block, onPatch }: {
  block: ChromeBlock
  onPatch: (changes: Partial<ChromeBlock>) => void
}) {
  if (['spacer', 'divider', 'image', 'logo', 'language_switcher'].includes(block.type)) return null
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-2 text-sm font-medium">Kiểu chữ</legend>
      <ColorField label="Màu chữ của khối" value={block.color} showHex onChange={(color) => onPatch({ color })} />
      <NumberInput
        label="Cỡ chữ của khối (px)"
        min={10}
        max={48}
        value={block.font_size}
        onChange={(font_size) => onPatch({ font_size })}
      />
      <FontField label="Phông chữ của khối" value={block.font_family} onChange={(font_family) => onPatch({ font_family })} />
      {block.type === 'brand' && block.show_title && (
        <div className="flex flex-col gap-3 border-t pt-3">
          <ColorField
            label="Màu chữ Trường Đại học Vinh"
            value={block.university_color}
            inheritedColor={block.color ?? '#07386e'}
            showHex
            onChange={(university_color) => onPatch({ university_color })}
          />
          <NumberInput
            label="Cỡ chữ Trường Đại học Vinh (px)"
            min={10}
            max={48}
            value={block.university_font_size}
            onChange={(university_font_size) => onPatch({ university_font_size })}
          />
          <FontField
            label="Phông chữ Trường Đại học Vinh"
            value={block.university_font_family}
            onChange={(university_font_family) => onPatch({ university_font_family })}
          />
        </div>
      )}
    </fieldset>
  )
}
