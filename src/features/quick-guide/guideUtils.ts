import type { UserRole } from '@/stores/authStore'
import { guides, introGuide } from './guides/index.ts'
import type { Guide, GuideStep } from './types.ts'

export function stepsForRole(guide: Guide, role: UserRole): GuideStep[] {
  return guide.steps.filter((step) => !step.roles || step.roles.includes(role))
}

export function guideForPath(pathname: string): Guide | undefined {
  const path = pathname.replace(/\/+$/, '')
  return guides.find((guide) => guide.path?.test(path))
}

const storageKey = (userId: string) => `ktcn-admin-guides-seen:${userId}`

// Giữ thêm trong bộ nhớ để hướng dẫn không lặp lại khi trình duyệt chặn localStorage.
const seenThisSession = new Set<string>()

function readSeen(userId: string): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(storageKey(userId)) ?? '[]')
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

export function hasSeen(userId: string, key: string): boolean {
  return seenThisSession.has(`${userId}:${key}`) || readSeen(userId).includes(key)
}

export function markSeen(userId: string, key: string): void {
  seenThisSession.add(`${userId}:${key}`)
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify([...new Set([...readSeen(userId), key])]))
  } catch {
    /* storage may be disabled */
  }
}

/** Hướng dẫn tự hiện khi vào trang: giới thiệu chung trước, sau đó mỗi trang một lần. */
export function nextAutoGuide(userId: string, pathname: string): Guide | undefined {
  if (!hasSeen(userId, introGuide.key)) return introGuide
  const guide = guideForPath(pathname)
  return guide && !hasSeen(userId, guide.key) ? guide : undefined
}
