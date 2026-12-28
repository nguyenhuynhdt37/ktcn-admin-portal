import { Field, TextField } from '@/features/settings/builder/BuilderFields'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { ChevronDown, ExternalLink } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { Toggle, UrlField } from './InspectorFields'
import { NumberInput } from './InspectorTypography'
import type { RenderedLink } from './preview-protocol'
import { overridesSiteInfo, siteInfoSection } from './site-info'
import type { ChromeBlock, ChromeSiteSettings, ChromeSlot } from './types'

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

/** Mở tab mới để không mất phần giao diện đang sửa mà chưa lưu. */
export function EditMenuLink({ code }: { code: 'header' | 'footer' }) {
  return (
    <div className="flex flex-col gap-1">
      <Button asChild variant="outline" size="sm">
        <Link to={`/menus?menu=${code}`} target="_blank" rel="noopener">
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          Sửa các mục trong menu
        </Link>
      </Button>
      <span className="text-xs text-muted-foreground">
        Mở trang Menu điều hướng ở tab mới. Mục nào có, dẫn đi đâu và thứ tự được sửa ở đó.
      </span>
    </div>
  )
}

/** Cho biết khối lấy dữ liệu từ Thông tin chung và mở đúng nhóm; đổi tab nên không mất phần đang sửa. */
export function SiteInfoLink({ block }: { block: ChromeBlock }) {
  const [, setSearchParams] = useSearchParams()
  const section = siteInfoSection(block)
  if (!section) return null
  return (
    <div className="flex flex-col gap-1 rounded-md border bg-muted/10 p-2">
      <span className="text-xs text-muted-foreground">
        {overridesSiteInfo(block)
          ? 'Khối đang có nội dung nhập riêng nên phần đó không đổi theo Thông tin chung. Xóa phần nhập riêng để lấy lại từ Thông tin chung.'
          : section === 'contact' || section === 'links'
            ? 'Nội dung lấy từ Thông tin chung.'
            : 'Để trống thì lấy từ Thông tin chung.'}
      </span>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setSearchParams({ tab: 'site-info', section }, { replace: true })}
      >
        Mở Thông tin chung
      </Button>
    </div>
  )
}

export function ContactFields({
  block,
  locale,
  siteSettings,
  slot,
  onPatch,
}: {
  block: ChromeBlock
  locale: 'vi' | 'en'
  siteSettings?: ChromeSiteSettings
  slot: ChromeSlot
  onPatch: (values: Partial<ChromeBlock>) => void
}) {
  const contactValue = (key: ChromeBlock['contact_items'][number]) => {
    const field =
      key === 'address' ? (`address_${locale}` as const) : key === 'facebook' ? 'facebook_url' : key
    return siteSettings?.[field]?.trim() || ''
  }
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-medium">Thông tin liên hệ (theo thứ tự)</legend>
      <p className="text-xs text-muted-foreground">
        Giá trị lấy từ Thông tin chung. Bản chỉnh sửa chưa lưu cũng hiển thị tại đây.
      </p>
      {block.contact_items.map((key, index) => (
        <div key={key} className="rounded-md border bg-muted/10 p-2 text-sm">
          <div className="flex items-center gap-1">
            <span className="min-w-0 flex-1 font-medium">{contacts[key]}</span>
            <Button
              variant="outline"
              size="sm"
              disabled={!index}
              aria-label={`Đưa ${contacts[key]} lên`}
              onClick={() => {
                const items = [...block.contact_items]
                ;[items[index - 1], items[index]] = [items[index], items[index - 1]]
                onPatch({ contact_items: items })
              }}
            >
              ↑
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={index === block.contact_items.length - 1}
              aria-label={`Đưa ${contacts[key]} xuống`}
              onClick={() => {
                const items = [...block.contact_items]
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
                onPatch({ contact_items: block.contact_items.filter((k) => k !== key) })
              }
            >
              Bỏ
            </Button>
          </div>
          <Input
            className="mt-1"
            aria-label={contacts[key]}
            value={contactValue(key)}
            placeholder="Chưa cấu hình"
            readOnly
          />
        </div>
      ))}
      <Field label="Thêm thông tin">
        <select
          value=""
          onChange={(e) =>
            onPatch({
              contact_items: [
                ...block.contact_items,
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
              ([key]) => !block.contact_items.includes(key as ChromeBlock['contact_items'][number])
            )
            .map(([key, label]) => (
              <option key={key} value={key}>
                {label} —{' '}
                {contactValue(key as ChromeBlock['contact_items'][number]) || 'Chưa có thông tin'}
              </option>
            ))}
        </select>
      </Field>
      {slot === 'header' && block.contact_items.includes('email') && (
        <p className="text-xs text-muted-foreground">
          CSS website luôn ẩn email trong header ở màn hình ≤ 599px.
        </p>
      )}
    </fieldset>
  )
}

export function RenderedLinksFields({ links }: { links: RenderedLink[] }) {
  return (
    <details className="chrome-property-disclosure group">
      <summary>
        <span>
          Liên kết đang hiển thị <span className="text-muted-foreground">({links.length})</span>
        </span>
        <ChevronDown aria-hidden="true" className="size-4 shrink-0 group-open:rotate-180" />
      </summary>
      <div className="flex flex-col gap-2 px-3 pb-3">
        {links.length ? (
          links.map(({ label, href }) => (
            <Field key={JSON.stringify([label, href])} label={label}>
              <Input value={href || label} readOnly />
            </Field>
          ))
        ) : (
          <p className="text-xs text-muted-foreground">Chưa có liên kết trong nguồn này.</p>
        )}
      </div>
    </details>
  )
}

export function LinkListFields({
  block,
  locale,
  onPatch,
}: {
  block: ChromeBlock
  locale: 'vi' | 'en'
  onPatch: (values: Partial<ChromeBlock>) => void
}) {
  const updateLink = (index: number, values: Partial<ChromeBlock['links'][number]>) =>
    onPatch({ links: block.links.map((link, i) => (i === index ? { ...link, ...values } : link)) })
  return (
    <>
      {block.type === 'links' && (
        <>
          <Field label="Nguồn dữ liệu">
            <select
              value={block.source}
              onChange={(e) => onPatch({ source: e.target.value as ChromeBlock['source'] })}
            >
              {Object.entries(sources).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          {block.source === 'footer_menu' && (
            <>
              <NumberInput
                label="Chỉ số cột menu (từ 0)"
                value={block.menu_index}
                min={0}
                max={20}
                onChange={(v) => onPatch({ menu_index: v ?? 0 })}
              />
              <EditMenuLink code="footer" />
            </>
          )}
          <NumberInput
            label="Số mục tối đa"
            value={block.item_limit}
            min={1}
            max={20}
            onChange={(v) => onPatch({ item_limit: v ?? 8 })}
          />
        </>
      )}
      {(block.type === 'social' || (block.type === 'links' && block.source === 'custom')) && (
        <fieldset className="flex min-w-0 flex-col gap-3">
          <legend className="mb-2 text-sm font-medium">Liên kết tự nhập</legend>
          {block.links.map((link, index) => (
            <div key={index} className="flex flex-col gap-2 rounded-md border p-2">
              <TextField
                key={locale}
                label={`Nhãn liên kết (${locale.toUpperCase()})`}
                maxLength={150}
                value={link[`label_${locale}`]}
                onChange={(value) => updateLink(index, { [`label_${locale}`]: value })}
              />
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
                    disabled={index + delta < 0 || index + delta >= block.links.length}
                    aria-label={`${delta < 0 ? 'Đưa lên' : 'Đưa xuống'} liên kết ${index + 1}`}
                    onClick={() => {
                      const links = [...block.links]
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
                  onClick={() => onPatch({ links: block.links.filter((_, i) => i !== index) })}
                >
                  Xóa liên kết {index + 1}
                </Button>
              </div>
            </div>
          ))}
          <Button
            variant="outline"
            size="sm"
            disabled={block.links.length >= 30}
            onClick={() =>
              onPatch({
                links: [
                  ...block.links,
                  { label_vi: '', label_en: '', href: '', open_in_new_tab: false },
                ],
              })
            }
          >
            Thêm liên kết
          </Button>
        </fieldset>
      )}
    </>
  )
}
