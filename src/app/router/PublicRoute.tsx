import { Navigate, useLocation } from 'react-router'
import { cmsHomePath, useAuthStore } from '@/stores/authStore'
import { toSafeInternalPath } from '@/shared/utils/security'

interface PublicRouteProps {
  children: React.ReactNode
}

export function PublicRoute({ children }: PublicRouteProps) {
  const { isAuthenticated, user } = useAuthStore()
  const location = useLocation()

  if (isAuthenticated) {
    const defaultPath = cmsHomePath(user)
    const rawFrom = (location.state as { from?: { pathname: string } })?.from?.pathname
    const from = toSafeInternalPath(rawFrom, defaultPath)
    return <Navigate to={from} replace />
  }

  return <>{children}</>
}
