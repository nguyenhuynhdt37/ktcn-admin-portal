import { ColorField } from '@/features/settings/builder/BuilderFields'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/components/ui/tabs'
import { InspectorContent, blockHasContent } from './InspectorContent'
import { InspectorDisplay } from './InspectorDisplay'
import { BlockTypography, NumberInput, blockHasTypography } from './InspectorTypography'
import { blockLabels, findBlock, rowLabels, zones } from './operations'
import type { RenderedLink } from './preview-protocol'
import type { ChromeSiteSettings, ChromeLayout, InspectorSection } from './types'

export function Inspector({
  siteSettings,
  renderedLinks,
  locale,
  onLocaleChange,
  layout,
  selection,
  section,
  onSectionChange,
  onChange,
  onUploadStateChange,
}: {
  siteSettings?: ChromeSiteSettings
  renderedLinks?: RenderedLink[]
  locale: 'vi' | 'en'
  onLocaleChange: (locale: 'vi' | 'en') => void
  layout: ChromeLayout
  selection: string | null
  section: InspectorSection
  onSectionChange: (section: InspectorSection) => void
  onChange: (layout: ChromeLayout) => void
  onUploadStateChange: (busy: boolean) => void
}) {
  const entry = selection ? findBlock(layout, selection) : undefined
  const row = layout.rows.find((r) => r.id === selection)
  const zone = zones(layout).find((z) => z.zone.id === selection)
  if (entry) {
    const { block } = entry
    const hasContent = blockHasContent(block)
    const hasTypography = blockHasTypography(block)
    const fallback = hasContent ? 'content' : hasTypography ? 'typography' : 'display'
    const activeSection =
      (section === 'content' && !hasContent) || (section === 'typography' && !hasTypography)
        ? fallback
        : section
    const patchBlock = (values: Partial<typeof block>) => {
      const next = structuredClone(layout)
      Object.assign(findBlock(next, block.id)!.block, values)
      onChange(next)
    }
    return (
      <Tabs
        value={activeSection}
        onValueChange={(value) => onSectionChange(value as InspectorSection)}
        className="chrome-block-inspector"
      >
        <div className="chrome-property-header">
          <div>
            <p className="text-xs text-muted-foreground">{rowLabels[entry.row.kind]}</p>
            <h2 className="text-base font-semibold leading-snug" data-inspector-title>
              {blockLabels[block.type]}
            </h2>
          </div>
          {(hasContent || hasTypography) && (
            <TabsList className="w-full gap-0.5" aria-label="Nhóm thuộc tính">
              {hasContent && (
                <TabsTrigger value="content" className="px-1 text-xs">
                  Nội dung
                </TabsTrigger>
              )}
              {hasTypography && (
                <TabsTrigger value="typography" className="px-1 text-xs">
                  Kiểu chữ
                </TabsTrigger>
              )}
              <TabsTrigger value="display" className="px-1 text-xs">
                Hiển thị
              </TabsTrigger>
            </TabsList>
          )}
        </div>
        {hasContent && (
          <TabsContent className="chrome-property-body" value="content">
            <InspectorContent
              key={block.id}
              block={block}
              slot={layout.slot}
              siteSettings={siteSettings}
              renderedLinks={renderedLinks}
              locale={locale}
              onLocaleChange={onLocaleChange}
              onPatch={patchBlock}
              onUploadStateChange={onUploadStateChange}
            />
          </TabsContent>
        )}
        {hasTypography && (
          <TabsContent className="chrome-property-body" value="typography">
            <BlockTypography key={block.id} block={block} onPatch={patchBlock} />
          </TabsContent>
        )}
        <TabsContent className="chrome-property-body" value="display">
          <InspectorDisplay entry={entry} onPatch={patchBlock} />
        </TabsContent>
      </Tabs>
    )
  }
  if (row)
    return (
      <div className="flex flex-col gap-4">
        <h2 className="text-base font-semibold" data-inspector-title>
          {rowLabels[row.kind]}
        </h2>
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
