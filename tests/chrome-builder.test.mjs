import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import {
  chromeBlockSchema,
  chromeLayoutSchema,
  validLayout,
} from '../src/features/appearance/schema.ts'
import { defaultLayouts } from '../src/features/appearance/defaults.ts'
import {
  addBlock,
  moveBlock,
  duplicateBlock,
  moveRow,
  removeBlock,
  addRow,
  removeZone,
  addZone,
  deleteFocus,
  canMoveBlock,
} from '../src/features/appearance/operations.ts'
import { validatePreviewMessage } from '../src/features/appearance/preview-protocol.ts'
import ts from 'typescript'
import vm from 'node:vm'
import {
  createHistory,
  commitHistory,
  undoHistory,
  redoHistory,
} from '../src/features/appearance/history.ts'
import { chromeStateSchema } from '../src/features/appearance/types.ts'
import { overridesSiteInfo, resolveTab, siteInfoSection } from '../src/features/appearance/site-info.ts'

test('chrome state accepts the split API response for each cet-v2 slot', () => {
  for (const slot of ['header', 'footer']) {
    const state = {
      slot,
      revision: 0,
      draft: null,
      published: null,
      published_version: null,
      default_layout: defaultLayouts[slot],
      versions: [],
      updated_at: null,
      updated_by: null,
    }
    assert.deepEqual(chromeStateSchema.parse(state), state)
  }
})

test('defaults exactly match the implemented backend fixture', () => {
  const fixture = JSON.parse(
    readFileSync(new URL('./fixtures/chrome_default_layouts.json', import.meta.url))
  )
  assert.deepEqual(defaultLayouts, fixture)
})
test('moves preserve content, are immutable, and reject incompatible rows', () => {
  const original = structuredClone(defaultLayouts.header)
  const moved = moveBlock(original, 'h-university', 'h-brandbar-end', 0)
  assert.equal(moved.rows[1].zones[1].blocks[0].id, 'h-university')
  assert.deepEqual(original, defaultLayouts.header)
  assert.deepEqual(moveBlock(original, 'h-search', 'h-navbar-main', 0), original)
  assert.deepEqual(moveBlock(original, 'h-search', 'missing', 0), original)
  assert.deepEqual(moveRow(original, 'h-navbar', 0), original)
})
test('same-zone moves use final positions; delete and duplicate use distinct copies', () => {
  const moved = moveBlock(defaultLayouts.header, 'h-university', 'h-topbar-end', 2)
  assert.equal(moved.rows[0].zones[1].blocks[2].id, 'h-university')
  const copy = duplicateBlock(defaultLayouts.header, 'h-university')
  assert.equal(copy.rows[0].zones[1].blocks.length, 4)
  assert.notEqual(copy.rows[0].zones[1].blocks[0].id, copy.rows[0].zones[1].blocks[1].id)
  assert.deepEqual(duplicateBlock(defaultLayouts.header, 'h-search'), defaultLayouts.header)
  assert.equal(removeBlock(copy, 'h-university').rows[0].zones[1].blocks.length, 3)
})
test('adding respects singleton and allowed type rules; removing zones preserves reading order', () => {
  const original = defaultLayouts.footer
  assert.deepEqual(addBlock(original, 'f-bottom-zone', 'navigation'), original)
  const next = addBlock(original, 'f-col-contact', 'search')
  assert.deepEqual(addBlock(next, 'f-col-links', 'search'), next)
  const reduced = removeZone(original, 'f-col-org')
  assert.deepEqual(
    reduced.rows[0].zones[0].blocks.map((b) => b.id),
    ['f-contact', 'f-faculties']
  )
  assert.equal(addRow(original, 'columns').rows.length, 3)
})
test('strict validation enforces URLs, IDs, singleton, row and publication constraints', () => {
  for (const href of ['//evil', 'javascript:alert(1)', '/a\\b', '/a\n']) {
    assert.equal(chromeBlockSchema.safeParse({ id: 'x', type: 'link', href }).success, false)
  }
  for (const href of ['', '#a', '/vi/a', 'https://example.com', 'mailto:a@b', 'tel:123']) {
    assert.equal(chromeBlockSchema.safeParse({ id: 'x', type: 'link', href }).success, true)
  }
  assert.equal(chromeBlockSchema.safeParse({ id: 'x', type: 'html' }).success, false)
  assert.equal(chromeBlockSchema.safeParse({ id: 'x', type: 'text', font_size: 9 }).success, false)
  assert.equal(
    chromeBlockSchema.safeParse({ id: 'x', type: 'logo', image_object_key: 'data:image/png,x' })
      .success,
    false
  )
  const duplicate = structuredClone(defaultLayouts.header)
  duplicate.rows[0].id = duplicate.rows[1].id
  assert.equal(chromeLayoutSchema.safeParse(duplicate).success, false)
  assert.equal(validLayout({ version: 1, slot: 'header', rows: [] }, 'header', true), null)
  assert.ok(validLayout({ version: 1, slot: 'header', rows: [] }, 'header'))
})
test('appearance history undo/redo retains snapshots and new edits clear redo', () => {
  let history = createHistory(defaultLayouts.footer)
  const edited = addRow(history.present, 'bottom')
  history = commitHistory(history, edited)
  history = undoHistory(history)
  assert.deepEqual(history.present, defaultLayouts.footer)
  assert.deepEqual(redoHistory(history).present, edited)
  history = commitHistory(history, addRow(history.present, 'columns'))
  assert.equal(history.future.length, 0)
})
test('preview accepts only exact origin, iframe window and strict messages', () => {
  const frame = {}
  const event = {
    origin: 'https://site.test',
    source: frame,
    data: { source: 'ktcn-chrome-preview', type: 'ready' },
  }
  assert.ok(validatePreviewMessage(event, frame, 'https://site.test'))
  assert.equal(validatePreviewMessage(event, {}, 'https://site.test'), null)
  assert.equal(validatePreviewMessage(event, frame, 'https://other.test'), null)
  for (const data of [
    null,
    { ...event.data, extra: true },
    { source: 'ktcn-chrome-preview', type: 'height', height: Infinity },
    { source: 'ktcn-chrome-preview', type: 'select', blockId: '<script>' },
  ]) {
    assert.equal(validatePreviewMessage({ ...event, data }, frame, event.origin), null)
  }
})
test('all allowed block/row combinations match the contract', () => {
  const expected = {
    topbar: ['contact', 'link', 'language_switcher', 'text', 'button', 'social'],
    brandbar: [
      'brand',
      'logo',
      'image',
      'search',
      'button',
      'text',
      'contact',
      'language_switcher',
      'link',
    ],
    navbar: ['navigation', 'button', 'link'],
    columns: [
      'logo',
      'image',
      'text',
      'contact',
      'links',
      'social',
      'button',
      'link',
      'divider',
      'spacer',
      'search',
      'language_switcher',
      'statistics',
    ],
    bottom: ['copyright', 'links', 'link', 'text', 'social', 'language_switcher', 'button'],
  }
  const types = [
    'brand',
    'logo',
    'image',
    'navigation',
    'search',
    'language_switcher',
    'contact',
    'link',
    'links',
    'text',
    'button',
    'social',
    'copyright',
    'statistics',
    'divider',
    'spacer',
  ]
  for (const [kind, allowed] of Object.entries(expected)) {
    for (const type of types) {
      const count = ['topbar', 'brandbar'].includes(kind) ? 2 : 1
      const value = {
        version: 1,
        slot: ['topbar', 'brandbar', 'navbar'].includes(kind) ? 'header' : 'footer',
        rows: [
          {
            id: 'row',
            kind,
            zones: Array.from({ length: count }, (_, i) => ({
              id: `zone-${i}`,
              blocks: i ? [] : [{ id: 'block', type }],
            })),
          },
        ],
      }
      assert.equal(
        chromeLayoutSchema.safeParse(value).success,
        allowed.includes(type),
        `${kind}/${type}`
      )
    }
  }
})

test('capacity limits reject oversized layouts and operations without losing content', () => {
  const layout = chromeLayoutSchema.parse({
    version: 1,
    slot: 'footer',
    rows: [
      {
        id: 'r',
        kind: 'columns',
        zones: Array.from({ length: 4 }, (_, z) => ({
          id: `z${z}`,
          blocks: Array.from({ length: 15 }, (_, b) => ({ id: `b${z}-${b}`, type: 'text' })),
        })),
      },
    ],
  })
  assert.deepEqual(addBlock(layout, 'z0', 'text'), layout)
  const tooMany = structuredClone(layout)
  tooMany.rows[0].zones[0].blocks.push(chromeBlockSchema.parse({ id: 'extra', type: 'text' }))
  assert.equal(chromeLayoutSchema.safeParse(tooMany).success, false)
  const tooLarge = structuredClone(layout)
  tooLarge.rows[0].zones.forEach((z) =>
    z.blocks.forEach((b) => {
      b.text_vi = 'x'.repeat(2000)
      b.text_en = 'x'.repeat(2000)
    })
  )
  assert.equal(chromeLayoutSchema.safeParse(tooLarge).success, false)
  const fullZone = structuredClone(defaultLayouts.footer)
  fullZone.rows[0].zones[0].blocks = Array.from({ length: 20 }, (_, i) =>
    chromeBlockSchema.parse({ id: `full-${i}`, type: 'text' })
  )
  assert.deepEqual(removeZone(fullZone, 'f-col-org'), fullZone)
  assert.deepEqual(addBlock(fullZone, 'f-col-contact', 'text'), fullZone)
  assert.equal(canMoveBlock(fullZone, 'f-faculties', 'f-col-contact'), false)
  assert.equal(canMoveBlock(fullZone, 'full-0', 'f-col-contact'), true)
  assert.equal(canMoveBlock(defaultLayouts.header, 'h-search', 'h-navbar-main'), false)
})

test('row/zone operations enforce shape and deletion focus follows reading order', () => {
  const next = addZone(defaultLayouts.footer, 'f-main')
  assert.equal(next.rows[0].zones.length, 4)
  assert.deepEqual(addZone(next, 'f-main'), next)
  assert.deepEqual(addZone(defaultLayouts.header, 'h-topbar'), defaultLayouts.header)
  const original = defaultLayouts.header
  assert.equal(deleteFocus(original, 'h-university'), 'h-webmail')
  assert.equal(deleteFocus(original, 'h-language'), 'h-webmail')
  assert.equal(deleteFocus(original, 'h-search'), 'add-h-brandbar-end')
  const reduced = removeZone(defaultLayouts.footer, 'f-col-contact')
  assert.deepEqual(
    reduced.rows[0].zones[0].blocks.map((b) => b.id),
    ['f-contact', 'f-faculties']
  )
  const extraBottom = addRow(defaultLayouts.footer, 'bottom')
  assert.deepEqual(addRow(extraBottom, 'bottom'), extraBottom)
})

test('committed settings service preserves footer_builder in its HTTP save payload', async () => {
  const source = readFileSync(
    new URL('../src/features/settings/services/settingService.ts', import.meta.url),
    'utf8'
  )
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText
  let request
  const exports = {}
  vm.runInNewContext(compiled, {
    exports,
    require: () => ({
      httpClient: {
        put: async (url, payload) => {
          request = { url, payload }
          return { data: payload }
        },
      },
    }),
  })
  const payload = { phone: '123', footer_builder: { version: 1, enabled: true, rows: [] } }
  await exports.settingService.updateSiteSettings(payload)
  assert.equal(request.url, '/admin/settings')
  assert.equal(request.payload, payload)
  assert.deepEqual(request.payload.footer_builder, payload.footer_builder)
})

test('old settings tab links open the merged site info tab', () => {
  assert.equal(resolveTab('branding'), 'site-info')
  assert.equal(resolveTab('contact-links'), 'site-info')
  assert.equal(resolveTab('site-info'), 'site-info')
  assert.equal(resolveTab('theme-effects'), 'theme-effects')
  assert.equal(resolveTab('la'), 'header-footer')
  assert.equal(resolveTab(null), 'header-footer')
})

test('blocks point at the site info group they read and report their own values', () => {
  assert.equal(siteInfoSection({ type: 'brand' }), 'brand')
  assert.equal(siteInfoSection({ type: 'links', source: 'useful_links' }), 'links')
  assert.equal(siteInfoSection({ type: 'links', source: 'faculties' }), null)
  assert.equal(siteInfoSection({ type: 'social', links: [] }), 'contact')
  assert.equal(siteInfoSection({ type: 'social', links: [{}] }), null)
  assert.equal(siteInfoSection({ type: 'search' }), null)
  assert.equal(overridesSiteInfo({ type: 'brand', title_vi: '', image_object_key: null }), false)
  assert.equal(overridesSiteInfo({ type: 'brand', image_object_key: 'a.png' }), true)
  assert.equal(overridesSiteInfo({ type: 'copyright', text_vi: '© {year}' }), true)
  assert.equal(overridesSiteInfo({ type: 'links', title_vi: 'x' }), false)
})
