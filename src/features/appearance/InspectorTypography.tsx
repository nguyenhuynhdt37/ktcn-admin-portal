import { useState } from 'react'
import { ColorField, Field } from '@/features/settings/builder/BuilderFields'
import { Input } from '@/shared/components/ui/input'
import { Segmented } from './Segmented'
import type { ChromeBlock } from './types'

export function NumberInput({
  label,
  accessibleLabel,
  value,
  min,
  max,
  onChange,
}: {
  label: string
  accessibleLabel?: string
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
        aria-label={accessibleLabel}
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

function FontField({
  label,
  accessibleLabel,
  value,
  onChange,
}: {
  label: string
  accessibleLabel: string
  value: FontFamily
  onChange: (value: FontFamily) => void
}) {
  return (
    <Field label={label}>
      <select
        aria-label={accessibleLabel}
        value={value ?? ''}
        onChange={(event) => onChange((event.target.value || null) as FontFamily)}
      >
        <option value="">Kế thừa</option>
        <option value="inter">Inter</option>
        <option value="manrope">Manrope</option>
        <option value="jetbrains_mono">JetBrains Mono</option>
      </select>
    </Field>
  )
}

export function BlockTypography({
  block,
  onPatch,
}: {
  block: ChromeBlock
  onPatch: (changes: Partial<ChromeBlock>) => void
}) {
  const [scope, setScope] = useState<'block' | 'university'>('block')
  const showUniversity = block.type === 'brand' && block.show_title
  const university = showUniversity && scope === 'university'
  const color = university ? block.university_color : block.color
  const fontSize = university ? block.university_font_size : block.font_size
  const fontFamily = university ? block.university_font_family : block.font_family
  const colorLabel = university ? 'Màu chữ Trường Đại học Vinh' : 'Màu chữ của khối'
  const sizeLabel = university ? 'Cỡ chữ Trường Đại học Vinh (px)' : 'Cỡ chữ của khối (px)'
  const familyLabel = university ? 'Phông chữ Trường Đại học Vinh' : 'Phông chữ của khối'

  return (
    <>
      {showUniversity && (
        <Segmented<'block' | 'university'>
          className="[&>button]:flex-1"
          label="Phạm vi kiểu chữ"
          value={scope}
          onChange={setScope}
          options={[
            { value: 'block', label: 'Cả khối', text: 'Cả khối' },
            { value: 'university', label: 'Dòng tên đại học', text: 'Tên đại học' },
          ]}
        />
      )}
      <ColorField
        key={scope}
        label={colorLabel}
        value={color}
        inheritedColor={university ? (block.color ?? '#07386e') : undefined}
        showHex
        onChange={(value) => onPatch(university ? { university_color: value } : { color: value })}
      />
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] gap-2">
        <NumberInput
          label="Cỡ chữ (px)"
          accessibleLabel={sizeLabel}
          min={10}
          max={48}
          value={fontSize}
          onChange={(value) =>
            onPatch(university ? { university_font_size: value } : { font_size: value })
          }
        />
        <FontField
          label="Phông chữ"
          accessibleLabel={familyLabel}
          value={fontFamily}
          onChange={(value) =>
            onPatch(university ? { university_font_family: value } : { font_family: value })
          }
        />
      </div>
    </>
  )
}

export function blockHasTypography(block: ChromeBlock) {
  return !['spacer', 'divider', 'image', 'logo', 'language_switcher'].includes(block.type)
}
