import { validLayout } from './schema.ts'
import type { ChromeLayout } from './schema.ts'

export function createHistory(initial: ChromeLayout) {
  return {
    past: [] as ChromeLayout[],
    present: initial,
    future: [] as ChromeLayout[],
    lastValid: initial,
    group: null as { key: string; at: number } | null,
  }
}
type History = ReturnType<typeof createHistory>
export function commitHistory(
  current: History,
  next: ChromeLayout,
  key: string | null = null,
  now = Date.now()
): History {
  if (JSON.stringify(current.present) === JSON.stringify(next)) return current
  const merge = key !== null && current.group?.key === key && now - current.group.at <= 750
  return {
    past: merge
      ? JSON.stringify(current.past.at(-1)) === JSON.stringify(next)
        ? current.past.slice(0, -1)
        : current.past
      : [...current.past.slice(-49), current.present],
    present: next,
    future: [],
    lastValid: validLayout(next, next.slot) ?? current.lastValid,
    group:
      key && (!merge || JSON.stringify(current.past.at(-1)) !== JSON.stringify(next))
        ? { key, at: now }
        : null,
  }
}
export function undoHistory(current: History): History {
  if (!current.past.length) return { ...current, group: null }
  const present = current.past.at(-1)!
  return {
    ...current,
    past: current.past.slice(0, -1),
    present,
    future: [current.present, ...current.future],
    lastValid: validLayout(present, present.slot) ?? current.lastValid,
    group: null,
  }
}
export function redoHistory(current: History): History {
  if (!current.future.length) return { ...current, group: null }
  const present = current.future[0]
  return {
    ...current,
    past: [...current.past, current.present],
    present,
    future: current.future.slice(1),
    lastValid: validLayout(present, present.slot) ?? current.lastValid,
    group: null,
  }
}
export function fieldEditKey(before: ChromeLayout, after: ChromeLayout): string | null {
  const changes: string[] = []
  let atomic = false
  function compare(a: unknown, b: unknown, path: string) {
    if (a === b || changes.length > 1) return
    if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) {
      a.forEach((value, index) => compare(value, b[index], `${path}.${index}`))
    } else if (
      a &&
      b &&
      typeof a === 'object' &&
      typeof b === 'object' &&
      !Array.isArray(a) &&
      !Array.isArray(b)
    ) {
      for (const key of new Set([...Object.keys(a), ...Object.keys(b)]))
        compare(a[key], b[key], `${path}.${key}`)
    } else {
      changes.push(path)
      if (
        typeof a === 'boolean' ||
        typeof b === 'boolean' ||
        (a !== null && typeof a === 'object') ||
        (b !== null && typeof b === 'object')
      )
        atomic = true
    }
  }
  compare(before, after, before.slot)
  if (atomic || changes.length !== 1) return null
  const path = changes[0].split('.')
  const row = before.rows[Number(path[2])]
  const block = row?.zones[Number(path[4])]?.blocks[Number(path[6])]
  return block ? `${block.id}.${path.slice(7).join('.')}` : changes[0]
}
