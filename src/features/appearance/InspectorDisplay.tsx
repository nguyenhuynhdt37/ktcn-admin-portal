import { ColorField, Field } from '@/features/settings/builder/BuilderFields'
import { blockHasImage } from './inspector-content'
import { Toggle } from './InspectorFields'
import { NumberInput } from './InspectorTypography'
import type { findBlock } from './operations'
import type { ChromeBlock } from './types'

export function InspectorDisplay({
  entry,
  onPatch,
}: {
  entry: NonNullable<ReturnType<typeof findBlock>>
  onPatch: (values: Partial<ChromeBlock>) => void
}) {
  const { block, row, zone } = entry
  const fixedMobile =
    row.kind === 'topbar' && row.zones[1]?.id === zone.id && ['link', 'button'].includes(block.type)
  return (
    <>
      <ColorField
        label="Màu nền"
        value={block.background}
        showHex
        onChange={(background) => onPatch({ background })}
      />
      {['text', 'copyright', 'links', 'social', 'link', 'button', 'contact'].includes(
        block.type
      ) && (
        <Field label="Căn nội dung">
          <select
            value={block.align ?? ''}
            onChange={(e) => onPatch({ align: (e.target.value || null) as ChromeBlock['align'] })}
          >
            <option value="">Kế thừa</option>
            <option value="left">Trái</option>
            <option value="center">Giữa</option>
            <option value="right">Phải</option>
          </select>
        </Field>
      )}
      <div className="grid grid-cols-2 gap-2">
        <NumberInput
          label="Khoảng đệm (px)"
          min={0}
          max={64}
          value={block.spacing}
          onChange={(spacing) => onPatch({ spacing })}
        />
        {blockHasImage(block) && (
          <NumberInput
            label="Rộng ảnh (px)"
            min={24}
            max={600}
            value={block.width}
            onChange={(width) => onPatch({ width })}
          />
        )}
      </div>
      <fieldset className="flex flex-col gap-1 border-t pt-2">
        <legend className="text-sm font-medium">Ẩn theo thiết bị</legend>
        <Toggle
          label="Máy tính"
          value={block.hidden_desktop}
          onChange={(hidden_desktop) => onPatch({ hidden_desktop })}
        />
        <Toggle
          label="Máy tính bảng"
          value={block.hidden_tablet}
          onChange={(hidden_tablet) => onPatch({ hidden_tablet })}
        />
        {fixedMobile ? (
          <p className="text-xs text-muted-foreground">
            Liên kết ở vùng này luôn ẩn trên điện thoại.
          </p>
        ) : (
          <Toggle
            label="Điện thoại"
            value={block.hidden_mobile}
            onChange={(hidden_mobile) => onPatch({ hidden_mobile })}
          />
        )}
      </fieldset>
    </>
  )
}
