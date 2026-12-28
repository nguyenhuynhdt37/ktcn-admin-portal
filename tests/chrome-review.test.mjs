import assert from 'node:assert/strict'
import { test } from 'node:test'
import { defaultLayouts } from '../src/features/appearance/defaults.ts'
import { chromeBlockSchema, isChromeUrl } from '../src/features/appearance/schema.ts'
import {
  addBlock,
  addRow,
  duplicateBlock,
  moveBlock,
  moveRow,
  paletteAvailability,
  keyboardNeighbor,
} from '../src/features/appearance/operations.ts'
import {
  createHistory,
  commitHistory,
  undoHistory,
  redoHistory,
  fieldEditKey,
} from '../src/features/appearance/history.ts'
import {
  readBackup,
  writeBackup,
  clearBackup,
  backupKey,
  syncBackup,
} from '../src/features/appearance/backup.ts'

function memoryStorage() {
  const values = new Map()
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  }
}

for (const slot of ['header', 'footer']) {
  test(`${slot} backup stays untouched while recovery is pending, even when clean`, () => {
    const calls = []
    const storage = {
      getItem: () => calls.push('get'),
      setItem: () => calls.push('set'),
      removeItem: () => calls.push('remove'),
    }
    for (const dirty of [false, true]) {
      syncBackup(defaultLayouts[slot], 9, dirty, true, storage)
    }
    assert.deepEqual(calls, [])
  })

  test(`${slot} dirty valid layout replaces the backup with its current base revision`, () => {
    const storage = memoryStorage()
    writeBackup(defaultLayouts[slot], 7, storage)
    const edited = addBlock(defaultLayouts[slot], defaultLayouts[slot].rows[0].zones[0].id, 'text')
    syncBackup(edited, 9, true, false, storage)
    assert.deepEqual(readBackup(slot, storage), { layout: edited, base_revision: 9 })
  })

  test(`${slot} dirty invalid layout retains the last valid backup`, () => {
    const storage = memoryStorage()
    writeBackup(defaultLayouts[slot], 7, storage)
    const previous = storage.getItem(backupKey(slot))
    const invalid = { ...defaultLayouts[slot], version: 2 }
    syncBackup(invalid, 9, true, false, storage)
    assert.equal(storage.getItem(backupKey(slot)), previous)
    clearBackup(slot, storage)
    syncBackup(invalid, 9, true, false, storage)
    assert.equal(readBackup(slot, storage), null)
  })

  test(`${slot} clean layout removes only its own backup after a manual revert`, () => {
    const storage = memoryStorage()
    for (const layout of Object.values(defaultLayouts)) writeBackup(layout, 7, storage)
    syncBackup(defaultLayouts[slot], 9, false, false, storage)
    assert.equal(storage.getItem(backupKey(slot)), null)
    const other = slot === 'header' ? 'footer' : 'header'
    assert.deepEqual(readBackup(other, storage), {
      layout: defaultLayouts[other],
      base_revision: 7,
    })
  })

  test(`${slot} undo to clean removes recovery on reload and redo writes it again`, () => {
    const storage = memoryStorage()
    const baseline = JSON.stringify(defaultLayouts[slot])
    let history = createHistory(defaultLayouts[slot])
    const edited = addBlock(history.present, history.present.rows[0].zones[0].id, 'text')
    const sync = () =>
      syncBackup(history.present, 7, JSON.stringify(history.present) !== baseline, false, storage)
    history = commitHistory(history, edited)
    sync()
    assert.deepEqual(readBackup(slot, storage), { layout: edited, base_revision: 7 })
    history = undoHistory(history)
    sync()
    assert.equal(readBackup(slot, storage), null)
    history = redoHistory(history)
    sync()
    assert.deepEqual(readBackup(slot, storage), { layout: edited, base_revision: 7 })
  })
}

test('backup synchronization tolerates unavailable storage when dirty or clean', () => {
  const denied = () => {
    throw Error('denied')
  }
  const storage = { getItem: denied, setItem: denied, removeItem: denied }
  for (const dirty of [false, true]) {
    assert.doesNotThrow(() => syncBackup(defaultLayouts.header, 7, dirty, false, storage))
  }
})

test('A4 same-field edits coalesce; pauses, other fields and structural actions form boundaries', () => {
  let state = createHistory(defaultLayouts.header)
  const structure = addBlock(state.present, 'h-topbar-start', 'text')
  state = commitHistory(state, structure, null, 0)
  const beforeTyping = state.present
  for (let i = 1; i <= 10; i++) {
    const next = structuredClone(state.present)
    next.rows[0].zones[1].blocks[0].title_vi = 'abcdefghij'.slice(0, i)
    state = commitHistory(state, next, fieldEditKey(state.present, next), i * 50)
  }
  assert.equal(state.past.length, 2)
  assert.deepEqual(undoHistory(state).present, beforeTyping)
  assert.deepEqual(undoHistory(undoHistory(state)).present, defaultLayouts.header)
  assert.deepEqual(redoHistory(undoHistory(state)).present, state.present)
  let next = structuredClone(state.present)
  next.rows[0].zones[1].blocks[0].title_en = 'English'
  state = commitHistory(state, next, fieldEditKey(state.present, next), 600)
  assert.equal(state.past.length, 3)
  next = structuredClone(state.present)
  next.rows[0].zones[1].blocks[0].title_en = 'After pause'
  state = commitHistory(state, next, fieldEditKey(state.present, next), 2000)
  assert.equal(state.past.length, 4)
  state = undoHistory(state)
  next = structuredClone(state.present)
  next.rows[0].zones[1].blocks[0].title_en = 'New edit'
  state = commitHistory(state, next, fieldEditKey(state.present, next), 2100)
  assert.equal(state.future.length, 0)
  assert.equal(state.past.length, 4)
})
test('A4 different link fields and blocks never coalesce', () => {
  const before = structuredClone(defaultLayouts.footer)
  before.rows[0].zones[1].blocks[0].links = [
    { label_vi: 'A', label_en: 'A', href: '/', open_in_new_tab: false },
  ]
  const first = structuredClone(before)
  first.rows[0].zones[1].blocks[0].links[0].label_vi = 'B'
  const second = structuredClone(first)
  second.rows[0].zones[1].blocks[0].links[0].href = '/path'
  assert.notEqual(fieldEditKey(before, first), fieldEditKey(first, second))
  const toggle = structuredClone(before)
  toggle.rows[0].zones[1].blocks[0].show_title = false
  assert.equal(fieldEditKey(before, toggle), null)
  const addedLink = structuredClone(before)
  addedLink.rows[0].zones[1].blocks[0].links.push({ ...before.rows[0].zones[1].blocks[0].links[0] })
  assert.equal(fieldEditKey(before, addedLink), null)
})

test('A4 long typing preserves earlier edits, returning to the original field value adds no undo step', () => {
  let state = createHistory(defaultLayouts.header)
  const structural = addBlock(state.present, 'h-topbar-start', 'text')
  state = commitHistory(state, structural, null, 0)
  for (let i = 1; i <= 100; i++) {
    const next = structuredClone(state.present)
    next.rows[0].zones[1].blocks[0].title_vi = 'a'.repeat(i)
    state = commitHistory(state, next, fieldEditKey(state.present, next), i * 10)
  }
  assert.equal(state.past.length, 2)
  const invalid = structuredClone(state.present)
  invalid.rows[0].zones[1].blocks[0].href = 'h'
  const lastValid = state.lastValid
  state = commitHistory(state, invalid, fieldEditKey(state.present, invalid), 1100)
  assert.deepEqual(state.lastValid, lastValid)
  const restored = structuredClone(state.present)
  restored.rows[0].zones[1].blocks[0].href = lastValid.rows[0].zones[1].blocks[0].href
  state = commitHistory(state, restored, fieldEditKey(state.present, restored), 1200)
  assert.equal(state.past.length, 2)
  assert.deepEqual(undoHistory(state).present, structural)
})
test('A5 palette drag uses any zone while add uses the selected zone', () => {
  for (const type of ['logo', 'image', 'links']) {
    const layout = type === 'links' ? defaultLayouts.footer : defaultLayouts.header
    const zone = type === 'links' ? 'f-bottom-zone' : 'h-topbar-start'
    assert.deepEqual(paletteAvailability(layout, zone, type), { drag: true, add: type === 'links' })
  }
  assert.deepEqual(paletteAvailability(defaultLayouts.header, 'h-topbar-start', 'navigation'), {
    drag: false,
    add: false,
  })
})
test('A7 backup is strict, slot-specific and contains only layout/base revision', () => {
  const values = new Map()
  const storage = {
    getItem: (k) => values.get(k) ?? null,
    setItem: (k, v) => values.set(k, v),
    removeItem: (k) => values.delete(k),
  }
  assert.equal(writeBackup(defaultLayouts.header, 7, storage), true)
  assert.deepEqual(Object.keys(JSON.parse(values.get(backupKey('header')))).sort(), [
    'base_revision',
    'layout',
  ])
  assert.equal(readBackup('header', storage).base_revision, 7)
  assert.equal(readBackup('footer', storage), null)
  const invalid = structuredClone(defaultLayouts.header)
  invalid.rows[0].zones[1].blocks[0].href = 'h'
  assert.equal(writeBackup(invalid, 7, storage), false)
  assert.deepEqual(readBackup('header', storage).layout, defaultLayouts.header)
  for (const raw of [
    'broken',
    JSON.stringify({ layout: defaultLayouts.footer, base_revision: 7 }),
    JSON.stringify({ layout: defaultLayouts.header, base_revision: 7, token: 'forbidden' }),
  ]) {
    values.set(backupKey('header'), raw)
    assert.equal(readBackup('header', storage), null)
  }
  writeBackup(defaultLayouts.header, 8, storage)
  clearBackup('header', storage)
  assert.equal(readBackup('header', storage), null)
  const denied = {
    getItem() {
      throw Error('denied')
    },
    setItem() {
      throw Error('denied')
    },
    removeItem() {
      throw Error('denied')
    },
  }
  assert.equal(readBackup('header', denied), null)
  assert.equal(writeBackup(defaultLayouts.header, 8, denied), false)
})
test('A10 URL brackets, internal whitespace, absent hosts and invalid ports are rejected', () => {
  for (const value of [
    '/x[0]',
    '#x]',
    'https://[::1]/',
    'https://x/a b',
    'https://x/a\u00a0b',
    'https://',
    'https:host',
    'https://x:65536',
    'https://x:-1',
  ]) {
    assert.equal(isChromeUrl(value), false, value)
    assert.equal(isChromeUrl(value, true), false, value)
  }
  for (const value of [
    '/x%20y',
    'https://x:65535/a',
    'mailto:a@x.test',
    'tel:123',
    '#fragment',
    '',
  ])
    assert.equal(isChromeUrl(value), true, value)
  assert.equal(isChromeUrl('assets/a b.png', true), false)
  assert.equal(
    chromeBlockSchema.safeParse({ id: 'a', type: 'text', title_vi: '😀'.repeat(127) + 'a' })
      .success,
    true
  )
  assert.equal(
    chromeBlockSchema.safeParse({ id: 'a', type: 'text', title_vi: '😀'.repeat(128) }).success,
    false
  )
})
test('A11 unfinished content does not disable structural operations and no-ops keep identity', () => {
  const layout = structuredClone(defaultLayouts.header)
  layout.rows[0].zones[1].blocks[0].href = 'h'
  const moved = moveBlock(layout, 'h-university', 'h-brandbar-end', 0)
  assert.equal(moved.rows[1].zones[1].blocks[0].href, 'h')
  assert.equal(addBlock(layout, 'h-topbar-start', 'text').rows[0].zones[0].blocks.length, 2)
  assert.equal(duplicateBlock(layout, 'h-university').rows[0].zones[1].blocks.length, 4)
  assert.equal(moveRow(layout, 'h-brandbar', 0).rows[0].id, 'h-brandbar')
  assert.equal(addRow({ ...layout, rows: layout.rows.slice(0, 2) }, 'navbar').rows.length, 3)
  assert.equal(moveBlock(layout, 'h-university', 'h-topbar-end', 0), layout)
  assert.equal(moveRow(layout, 'h-topbar', 0), layout)
  assert.equal(moveBlock(layout, 'h-search', 'h-navbar-main', 0), layout)
})

test('keyboard dragging follows logical neighbors even when selected block height differs', () => {
  assert.equal(
    keyboardNeighbor(defaultLayouts.header, 'h-university', 'h-university', 1),
    'h-webmail'
  )
  assert.equal(
    keyboardNeighbor(defaultLayouts.header, 'h-university', 'h-webmail', 1),
    'h-language'
  )
  assert.equal(
    keyboardNeighbor(defaultLayouts.header, 'h-university', 'h-webmail', -1),
    'h-university'
  )
  assert.equal(keyboardNeighbor(defaultLayouts.header, 'h-navbar', 'h-navbar', -1), 'h-navbar')
  assert.equal(keyboardNeighbor(defaultLayouts.header, 'h-topbar', 'h-topbar', 1), 'h-brandbar')
  assert.equal(keyboardNeighbor(defaultLayouts.header, 'h-topbar', 'h-brandbar', 1), 'h-brandbar')
})
