import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { getUserRole, useAuthStore } from '@/stores/authStore'
import { introGuide } from './guides/index.ts'
import { guideForPath, markSeen, nextAutoGuide, stepsForRole } from './guideUtils.ts'
import { runGuide } from './runGuide.ts'
import type { Guide } from './types.ts'

/** Tự hiện hướng dẫn ở lần đầu và cho mở lại khi cần. `setMenuOpen` mở menu trên điện thoại. */
export function useQuickGuide(setMenuOpen: (open: boolean) => void) {
  const { pathname } = useLocation()
  const user = useAuthStore((state) => state.user)
  const userId = user?.id
  const role = getUserRole(user)
  const [active, setActive] = useState(false)
  const stopRef = useRef<(() => void) | null>(null)

  const start = useCallback(
    (guide: Guide) => {
      if (!userId) return
      stopRef.current?.()
      stopRef.current = runGuide({
        steps: stepsForRole(guide, role),
        setMenuOpen,
        onStart: () => {
          markSeen(userId, guide.key)
          setActive(true)
        },
        onEnd: () => {
          setActive(false)
          setMenuOpen(false)
        },
      })
    },
    [userId, role, setMenuOpen]
  )

  useEffect(() => {
    // "/" chỉ chuyển hướng tới trang chính của từng loại tài khoản.
    const guide = userId && pathname !== '/' ? nextAutoGuide(userId, pathname) : undefined
    if (guide) start(guide)
    return () => stopRef.current?.()
  }, [userId, pathname, start])

  const pageGuide = guideForPath(pathname)
  return {
    active,
    startIntro: () => start(introGuide),
    startPage: pageGuide ? () => start(pageGuide) : undefined,
  }
}
