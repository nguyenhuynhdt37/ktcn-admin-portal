import { useId } from 'react'
import { Field, ColorField, TextField } from '@/features/settings/builder/BuilderFields'
import { ImageUploadBox } from './ImageUploadBox'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { Switch } from '@/shared/components/ui/switch'
import { blockLabels, findBlock, rowLabels, zones } from './operations'
import type { ChromeBlock, ChromeContactInfo, ChromeLayout } from './types'
import { isChromeUrl } from './schema'

function UrlField({
  label,
  value,
  onChange,
  maxLength = 500,
  image = false,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  maxLength?: number
  image?: boolean
}) {
  const id = useId()
  const invalid = !isChromeUrl(value, image) || value.length > maxLength
  return (
    <Field label={label}>
      <Input
        value={value}
        maxLength={maxLength}
        aria-invalid={invalid}
        aria-describedby={invalid ? id : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
      {invalid && (
        <span id={id} className="text-xs text-destructive">
          Nhập đường dẫn hợp lệ, không có khoảng trắng hoặc dấu ngoặc vuông.
        </span>
      )}
    </Field>
  )
}

function Toggle({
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
function NumberInput({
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
const contacts: Record<ChromeBlock['contact_items'][number], string> = {
  address: 'Địa chỉ',
  phone: 'Điện thoại',
  email: 'Email',
  website: 'Website',
  facebook: 'Facebook',
}
const sources: Record<ChromeBlock['source'], string> = {
  custom: 'Tự nhập',
  useful_links: 'Liên kết hữu ích',
  quick_links: 'Liên kết nhanh',
  external_links: 'Liên kết ngoài',
  faculties: 'Các khoa',
  footer_menu: 'Menu footer',
}
function BlockFields({
  contactInfo,
  locale,
  layout,
  id,
  onPatch,
  onUploadStateChange,
}: {
  contactInfo?: ChromeContactInfo
  locale: 'vi' | 'en'
  layout: ChromeLayout
  id: string
  onPatch: (values: Partial<ChromeBlock>) => void
  onUploadStateChange: (busy: boolean) => void
}) {
  const { block: b, row, zone } = findBlock(layout, id)!
  const contactValue = (key: ChromeBlock['contact_items'][number]) => {
    const field =
      key === 'address' ? (`address_${locale}` as const) : key === 'facebook' ? 'facebook_url' : key
    return contactInfo?.[field]?.trim() || ''
  }
  const title =
    ['brand', 'search', 'link', 'button', 'links', 'text'].includes(b.type) ||
    (b.type === 'contact' && layout.slot === 'footer')
  const hasShowTitle =
    ['brand', 'links', 'text'].includes(b.type) ||
    (b.type === 'contact' && layout.slot === 'footer')
  const media = ['brand', 'logo', 'image'].includes(b.type)
  const linked = ['brand', 'logo', 'image', 'link', 'button'].includes(b.type)
  const fixedMobile =
    row.kind === 'topbar' && row.zones[1]?.id === zone.id && ['link', 'button'].includes(b.type)
  const updateLink = (index: number, values: Partial<ChromeBlock['links'][number]>) =>
    onPatch({ links: b.links.map((link, i) => (i === index ? { ...link, ...values } : link)) })
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-base font-semibold">{blockLabels[b.type]}</h2>
      {title && (
        <>
          {(['vi', 'en'] as const).map((lang) => (
            <TextField
              key={lang}
              label={`${b.type === 'search' ? 'Gợi ý tìm kiếm' : 'Tiêu đề'} (${lang.toUpperCase()})`}
              value={b[`title_${lang}`]}
              onChange={(v) => onPatch({ [`title_${lang}`]: v })}
            />
          ))}
        </>
      )}
      {hasShowTitle && (
        <Toggle
          label="Hiện tiêu đề"
          value={b.show_title}
          onChange={(v) => onPatch({ show_title: v })}
        />
      )}
      {['text', 'copyright'].includes(b.type) && (
        <>
          {(['vi', 'en'] as const).map((lang) => (
            <TextField
              key={lang}
              multiline
              maxLength={2000}
              label={`Nội dung (${lang.toUpperCase()})`}
              value={b[`text_${lang}`]}
              onChange={(v) => onPatch({ [`text_${lang}`]: v })}
            />
          ))}
          {b.type === 'copyright' && (
            <p className="text-xs text-muted-foreground">
              Để trống để dùng cấu hình. {'{year}'} tự thay bằng năm hiện tại.
            </p>
          )}
        </>
      )}
      {linked && (
        <>
          <UrlField
            label="Đường dẫn"
            maxLength={500}
            value={b.href}
            onChange={(v) => onPatch({ href: v })}
          />
          <Toggle
            label="Mở liên kết ở tab mới"
            value={b.open_in_new_tab}
            onChange={(v) => onPatch({ open_in_new_tab: v })}
          />
        </>
      )}
      {['link', 'button'].includes(b.type) && (
        <Field label="Biểu tượng">
          <select
            value={b.icon}
            onChange={(e) => onPatch({ icon: e.target.value as ChromeBlock['icon'] })}
          >
            <option value="none">Không</option>
            <option value="university">Đại học Vinh</option>
          </select>
        </Field>
      )}
      {media && (
        <>
          <ImageUploadBox
            key={b.id}
            label="Hình ảnh của khối"
            description="Để trống logo/thương hiệu để dùng cấu hình website."
            value={b.image_object_key}
            onChange={(v) => onPatch({ image_object_key: v })}
            onUploadStateChange={onUploadStateChange}
          />
          <UrlField
            image
            label="Khóa đối tượng hoặc URL ảnh"
            maxLength={512}
            value={b.image_object_key ?? ''}
            onChange={(v) => onPatch({ image_object_key: v || null })}
          />
          {(['vi', 'en'] as const).map((lang) => (
            <TextField
              key={lang}
              label={`Mô tả ảnh (${lang.toUpperCase()})`}
              value={b[`image_alt_${lang}`]}
              onChange={(v) => onPatch({ [`image_alt_${lang}`]: v })}
            />
          ))}
          <NumberInput
            label="Chiều rộng ảnh (px)"
            min={24}
            max={600}
            value={b.width}
            onChange={(v) => onPatch({ width: v })}
          />
        </>
      )}
      {b.type === 'navigation' && (
        <>
          <p className="text-xs text-muted-foreground">Nội dung lấy từ menu header hiện có.</p>
          <Toggle
            label="Hiện Trang chủ"
            value={b.show_home}
            onChange={(v) => onPatch({ show_home: v })}
          />
          <Toggle
            label="Hiện Liên hệ"
            value={b.show_contact_link}
            onChange={(v) => onPatch({ show_contact_link: v })}
          />
        </>
      )}
      {b.type === 'contact' && (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-medium">Thông tin liên hệ (theo thứ tự)</legend>
          <p className="text-xs text-muted-foreground">
            Giá trị lấy từ mục Liên hệ, Lối tắt & Bản quyền. Bản chỉnh sửa chưa lưu cũng hiển thị
            tại đây.
          </p>
          {b.contact_items.map((key, index) => (
            <div key={key} className="rounded-md border bg-muted/10 p-2 text-sm">
              <div className="flex items-center gap-1">
                <span className="min-w-0 flex-1 font-medium">{contacts[key]}</span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!index}
                  aria-label={`Đưa ${contacts[key]} lên`}
                  onClick={() => {
                    const items = [...b.contact_items]
                    ;[items[index - 1], items[index]] = [items[index], items[index - 1]]
                    onPatch({ contact_items: items })
                  }}
                >
                  ↑
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={index === b.contact_items.length - 1}
                  aria-label={`Đưa ${contacts[key]} xuống`}
                  onClick={() => {
                    const items = [...b.contact_items]
                    ;[items[index], items[index + 1]] = [items[index + 1], items[index]]
                    onPatch({ contact_items: items })
                  }}
                >
                  ↓
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Bỏ ${contacts[key]}`}
                  onClick={() =>
                    onPatch({ contact_items: b.contact_items.filter((k) => k !== key) })
                  }
                >
                  Bỏ
                </Button>
              </div>
              <p className="mt-1 break-words text-xs text-muted-foreground [overflow-wrap:anywhere]">
                {contactValue(key) || 'Chưa có thông tin — chưa hiển thị trên website.'}
              </p>
            </div>
          ))}
          <Field label="Thêm thông tin">
            <select
              value=""
              onChange={(e) =>
                onPatch({
                  contact_items: [
                    ...b.contact_items,
                    e.target.value as ChromeBlock['contact_items'][number],
                  ],
                })
              }
            >
              <option value="" disabled>
                Chọn thông tin…
              </option>
              {Object.entries(contacts)
                .filter(
                  ([key]) => !b.contact_items.includes(key as ChromeBlock['contact_items'][number])
                )
                .map(([key, label]) => (
                  <option key={key} value={key}>
                    {label} —{' '}
                    {contactValue(key as ChromeBlock['contact_items'][number]) ||
                      'Chưa có thông tin'}
                  </option>
                ))}
            </select>
          </Field>
          {layout.slot === 'header' && b.contact_items.includes('email') && (
            <p className="text-xs text-muted-foreground">
              CSS website luôn ẩn email trong header ở màn hình ≤ 599px.
            </p>
          )}
        </fieldset>
      )}
      {b.type === 'links' && (
        <>
          <Field label="Nguồn dữ liệu">
            <select
              value={b.source}
              onChange={(e) => onPatch({ source: e.target.value as ChromeBlock['source'] })}
            >
              {Object.entries(sources).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          {b.source === 'footer_menu' && (
            <NumberInput
              label="Chỉ số cột menu (từ 0)"
              value={b.menu_index}
              min={0}
              max={20}
              onChange={(v) => onPatch({ menu_index: v ?? 0 })}
            />
          )}
          <NumberInput
            label="Số mục tối đa"
            value={b.item_limit}
            min={1}
            max={20}
            onChange={(v) => onPatch({ item_limit: v ?? 8 })}
          />
        </>
      )}
      {(b.type === 'social' || (b.type === 'links' && b.source === 'custom')) && (
        <fieldset className="flex min-w-0 flex-col gap-3">
          <legend className="mb-2 text-sm font-medium">Liên kết tự nhập</legend>
          {b.links.map((link, index) => (
            <div key={index} className="flex flex-col gap-2 rounded-md border p-2">
              {(['vi', 'en'] as const).map((lang) => (
                <TextField
                  key={lang}
                  label={`Tên ${index + 1} (${lang.toUpperCase()})`}
                  maxLength={150}
                  value={link[`label_${lang}`]}
                  onChange={(v) => updateLink(index, { [`label_${lang}`]: v })}
                />
              ))}
              <UrlField
                label={`Đường dẫn ${index + 1}`}
                maxLength={500}
                value={link.href}
                onChange={(v) => updateLink(index, { href: v })}
              />
              <Toggle
                label="Mở ở tab mới"
                value={link.open_in_new_tab}
                onChange={(v) => updateLink(index, { open_in_new_tab: v })}
              />
              <div className="flex flex-wrap gap-1">
                {[-1, 1].map((delta) => (
                  <Button
                    key={delta}
                    variant="outline"
                    size="sm"
                    disabled={index + delta < 0 || index + delta >= b.links.length}
                    aria-label={`${delta < 0 ? 'Đưa lên' : 'Đưa xuống'} liên kết ${index + 1}`}
                    onClick={() => {
                      const links = [...b.links]
                      ;[links[index], links[index + delta]] = [links[index + delta], links[index]]
                      onPatch({ links })
                    }}
                  >
                    {delta < 0 ? '↑' : '↓'}
                  </Button>
                ))}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onPatch({ links: b.links.filter((_, i) => i !== index) })}
                >
                  Xóa liên kết {index + 1}
                </Button>
              </div>
            </div>
          ))}
          <Button
            variant="outline"
            size="sm"
            disabled={b.links.length >= 30}
            onClick={() =>
              onPatch({
                links: [
                  ...b.links,
                  { label_vi: '', label_en: '', href: '', open_in_new_tab: false },
                ],
              })
            }
          >
            Thêm liên kết
          </Button>
        </fieldset>
      )}
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-sm font-medium">Kiểu hiển thị · trống là kế thừa</legend>
        {['text', 'copyright', 'links', 'social', 'link', 'button', 'contact'].includes(b.type) && (
          <Field label="Căn nội dung">
            <select
              value={b.align ?? ''}
              onChange={(e) => onPatch({ align: (e.target.value || null) as ChromeBlock['align'] })}
            >
              <option value="">Kế thừa</option>
              <option value="left">Trái</option>
              <option value="center">Giữa</option>
              <option value="right">Phải</option>
            </select>
          </Field>
        )}
        {![
          'spacer',
          'divider',
          'image',
          'logo',
          'search',
          'language_switcher',
          'statistics',
        ].includes(b.type) && (
          <>
            <ColorField label="Màu chữ" value={b.color} onChange={(v) => onPatch({ color: v })} />
            <NumberInput
              label="Cỡ chữ (px)"
              min={10}
              max={48}
              value={b.font_size}
              onChange={(v) => onPatch({ font_size: v })}
            />
          </>
        )}
        <ColorField
          label="Màu nền"
          value={b.background}
          onChange={(v) => onPatch({ background: v })}
        />
        <NumberInput
          label="Khoảng đệm (px)"
          min={0}
          max={64}
          value={b.spacing}
          onChange={(v) => onPatch({ spacing: v })}
        />
      </fieldset>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">Ẩn độc lập theo thiết bị</legend>
        <Toggle
          label="Ẩn desktop (≥ 992px)"
          value={b.hidden_desktop}
          onChange={(v) => onPatch({ hidden_desktop: v })}
        />
        <Toggle
          label="Ẩn tablet (600–991px)"
          value={b.hidden_tablet}
          onChange={(v) => onPatch({ hidden_tablet: v })}
        />
        {fixedMobile ? (
          <p className="text-xs text-muted-foreground">
            Liên kết ở vùng thứ hai của thanh trên luôn ẩn trên mobile (≤ 599px) do CSS website.
          </p>
        ) : (
          <Toggle
            label="Ẩn mobile (≤ 599px)"
            value={b.hidden_mobile}
            onChange={(v) => onPatch({ hidden_mobile: v })}
          />
        )}
      </fieldset>
    </div>
  )
}
export function Inspector({
  contactInfo,
  locale = 'vi',
  layout,
  selection,
  onChange,
  onUploadStateChange,
}: {
  contactInfo?: ChromeContactInfo
  locale?: 'vi' | 'en'
  layout: ChromeLayout
  selection: string | null
  onChange: (layout: ChromeLayout) => void
  onUploadStateChange: (busy: boolean) => void
}) {
  const entry = selection ? findBlock(layout, selection) : undefined
  const row = layout.rows.find((r) => r.id === selection)
  const zone = zones(layout).find((z) => z.zone.id === selection)
  if (entry)
    return (
      <BlockFields
        contactInfo={contactInfo}
        locale={locale}
        layout={layout}
        id={entry.block.id}
        onUploadStateChange={onUploadStateChange}
        onPatch={(values) => {
          const next = structuredClone(layout)
          Object.assign(findBlock(next, entry.block.id)!.block, values)
          onChange(next)
        }}
      />
    )
  if (row)
    return (
      <div className="flex flex-col gap-4">
        <h2 className="text-base font-semibold">{rowLabels[row.kind]}</h2>
        <ColorField
          label="Màu nền hàng"
          value={row.background}
          onChange={(background) =>
            onChange({
              ...layout,
              rows: layout.rows.map((r) => (r.id === row.id ? { ...r, background } : r)),
            })
          }
        />
        <ColorField
          label="Màu chữ hàng"
          value={row.color}
          onChange={(color) =>
            onChange({
              ...layout,
              rows: layout.rows.map((r) => (r.id === row.id ? { ...r, color } : r)),
            })
          }
        />
        <NumberInput
          label="Khoảng đệm dọc (px)"
          min={0}
          max={96}
          value={row.padding_y}
          onChange={(padding_y) =>
            onChange({
              ...layout,
              rows: layout.rows.map((r) => (r.id === row.id ? { ...r, padding_y } : r)),
            })
          }
        />
      </div>
    )
  if (zone)
    return (
      <div className="flex flex-col gap-4">
        <h2 className="text-base font-semibold">{zone.name}</h2>
        {zone.row.kind === 'columns' ? (
          <NumberInput
            label="Tỷ lệ chiều rộng (1–12; trống = đều)"
            min={1}
            max={12}
            value={zone.zone.width}
            onChange={(width) => {
              const next = structuredClone(layout)
              zones(next).find((z) => z.zone.id === zone.zone.id)!.zone.width = width
              onChange(next)
            }}
          />
        ) : (
          <p className="text-sm text-muted-foreground">
            Chiều rộng vùng được CSS của hàng quản lý.
          </p>
        )}
      </div>
    )
  return (
    <p className="text-sm text-muted-foreground">Chọn hàng, vùng hoặc khối để chỉnh thuộc tính.</p>
  )
}
