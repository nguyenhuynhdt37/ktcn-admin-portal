import { ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'
import { Field, TextField } from '@/features/settings/builder/BuilderFields'
import { ImageUploadBox } from './ImageUploadBox'
import { Toggle, UrlField } from './InspectorFields'
import {
  ContactFields,
  EditMenuLink,
  LinkListFields,
  RenderedLinksFields,
  SiteInfoLink,
} from './InspectorLinks'
import { Segmented } from './Segmented'
import {
  blockHasImage,
  inheritedImage,
  inheritedImageAlt,
  inheritedText,
  inheritedTitle,
} from './inspector-content'
import type { RenderedLink } from './preview-protocol'
import type { ChromeBlock, ChromeSiteSettings, ChromeSlot } from './types'

export function blockHasContent(block: ChromeBlock) {
  return !['divider', 'spacer', 'statistics', 'language_switcher'].includes(block.type)
}

const languages = [
  { value: 'vi' as const, label: 'Tiếng Việt', text: 'VI' },
  { value: 'en' as const, label: 'Tiếng Anh', text: 'EN' },
]

function Disclosure({ label, children }: { label: string; children: ReactNode }) {
  return (
    <details className="chrome-property-disclosure group">
      <summary>
        {label}
        <ChevronDown aria-hidden="true" className="size-4 shrink-0 group-open:rotate-180" />
      </summary>
      <div className="flex flex-col gap-3 px-3 pb-3">{children}</div>
    </details>
  )
}

export function InspectorContent({
  block,
  slot,
  siteSettings,
  renderedLinks,
  locale,
  onLocaleChange,
  onPatch,
  onUploadStateChange,
}: {
  block: ChromeBlock
  slot: ChromeSlot
  siteSettings?: ChromeSiteSettings
  renderedLinks?: RenderedLink[]
  locale: 'vi' | 'en'
  onLocaleChange: (locale: 'vi' | 'en') => void
  onPatch: (values: Partial<ChromeBlock>) => void
  onUploadStateChange: (busy: boolean) => void
}) {
  const brand = block.type === 'brand'
  const contact = block.type === 'contact'
  const hasTitle =
    ['brand', 'search', 'link', 'button', 'links', 'text', 'admin_login'].includes(block.type) ||
    (contact && slot === 'footer')
  const hasText = ['brand', 'text', 'copyright'].includes(block.type)
  const hasShowTitle =
    ['brand', 'links', 'text'].includes(block.type) || (contact && slot === 'footer')
  const hasImage = blockHasImage(block)
  const hasLink = brand || ['logo', 'image', 'link', 'button'].includes(block.type)
  const titleLabel =
    block.type === 'search' ? 'Gợi ý tìm kiếm' : brand ? 'Tên trường trực thuộc' : 'Tiêu đề'
  const languageLabel = locale.toUpperCase()
  const hasCustomLinks =
    block.type === 'social' || (block.type === 'links' && block.source === 'custom')
  const showRenderedLinks =
    block.type === 'navigation' ||
    (block.type === 'links' && block.source !== 'custom') ||
    (block.type === 'social' && !block.links.length)

  const textField = hasText && (
    <TextField
      key={`${block.id}-text-${locale}`}
      multiline={!brand}
      maxLength={brand ? 255 : 2000}
      label={`${brand ? 'Tên đại học' : 'Nội dung'} (${languageLabel})`}
      value={block[`text_${locale}`]}
      inheritedValue={inheritedText(block, siteSettings, locale)}
      onChange={(v) => onPatch({ [`text_${locale}`]: v })}
    />
  )

  const linkFields = hasLink && (
    <>
      <UrlField
        key={`${block.id}-href`}
        label="Đường dẫn"
        value={block.href}
        inheritedValue={brand ? '/' : ''}
        onChange={(v) => onPatch({ href: v })}
      />
      <Toggle
        label="Mở liên kết ở tab mới"
        value={block.open_in_new_tab}
        onChange={(v) => onPatch({ open_in_new_tab: v })}
      />
    </>
  )

  const defaultImage = hasImage ? inheritedImage(block, siteSettings, slot) : ''
  const imageFields = hasImage && (
    <>
      <ImageUploadBox
        key={block.id}
        label="Hình ảnh của khối"
        description={
          defaultImage ? 'Dùng ảnh website khi chưa chọn ảnh riêng cho khối.' : undefined
        }
        value={block.image_object_key}
        inheritedValue={defaultImage}
        onChange={(v) => onPatch({ image_object_key: v })}
        onUploadStateChange={onUploadStateChange}
      />
      <UrlField
        key={`${block.id}-image`}
        image
        label="Khóa đối tượng hoặc URL ảnh"
        maxLength={512}
        value={block.image_object_key ?? ''}
        inheritedValue={defaultImage}
        onChange={(v) => onPatch({ image_object_key: v || null })}
      />
      <TextField
        key={`${block.id}-alt-${locale}`}
        label={`Mô tả ảnh (${languageLabel})`}
        value={block[`image_alt_${locale}`]}
        inheritedValue={inheritedImageAlt(block, siteSettings, locale)}
        onChange={(v) => onPatch({ [`image_alt_${locale}`]: v })}
      />
    </>
  )

  return (
    <>
      {(hasTitle || hasText || hasImage || hasCustomLinks || contact || showRenderedLinks) && (
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium">Ngôn ngữ</span>
          <Segmented
            label="Ngôn ngữ nội dung và xem trước"
            value={locale}
            onChange={onLocaleChange}
            options={languages}
          />
        </div>
      )}
      <SiteInfoLink block={block} />
      {brand && textField}
      {hasTitle && (
        <TextField
          key={`${block.id}-title-${locale}`}
          label={`${titleLabel} (${languageLabel})`}
          value={block[`title_${locale}`]}
          inheritedValue={inheritedTitle(block, siteSettings, locale)}
          onChange={(v) => onPatch({ [`title_${locale}`]: v })}
        />
      )}
      {!brand && textField}
      {hasShowTitle && (
        <Toggle
          label="Hiện tiêu đề"
          value={block.show_title}
          onChange={(v) => onPatch({ show_title: v })}
        />
      )}
      {block.type === 'copyright' && (
        <p className="text-xs text-muted-foreground">{'{year}'} tự thay bằng năm hiện tại.</p>
      )}
      {brand ? <Disclosure label="Logo và mô tả ảnh">{imageFields}</Disclosure> : imageFields}
      {brand ? <Disclosure label="Liên kết">{linkFields}</Disclosure> : linkFields}
      {['link', 'button'].includes(block.type) && (
        <Field label="Biểu tượng">
          <select
            value={block.icon}
            onChange={(e) => onPatch({ icon: e.target.value as ChromeBlock['icon'] })}
          >
            <option value="none">Không</option>
            <option value="university">Đại học Vinh</option>
          </select>
        </Field>
      )}
      {block.type === 'navigation' && (
        <>
          <EditMenuLink code="header" />
          <Toggle
            label="Hiện Trang chủ"
            value={block.show_home}
            onChange={(v) => onPatch({ show_home: v })}
          />
          <Toggle
            label="Hiện Liên hệ"
            value={block.show_contact_link}
            onChange={(v) => onPatch({ show_contact_link: v })}
          />
        </>
      )}
      {contact && <ContactFields {...{ block, locale, siteSettings, slot, onPatch }} />}
      {(block.type === 'links' || block.type === 'social') && (
        <LinkListFields key={block.id} {...{ block, locale, onPatch }} />
      )}
      {showRenderedLinks && renderedLinks !== undefined && (
        <RenderedLinksFields links={renderedLinks} />
      )}
    </>
  )
}
