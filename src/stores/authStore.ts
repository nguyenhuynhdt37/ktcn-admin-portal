import { create } from 'zustand'

export type UserRole = 'super_admin' | 'admin' | 'faculty_admin' | 'collaborator'

export const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: 'Super Admin',
  admin: 'Quản trị viên',
  faculty_admin: 'Tài khoản Khoa',
  collaborator: 'Cộng tác viên',
}

export interface User {
  id: string
  username: string
  email: string
  full_name: string
  avatar_url: string | null
  role?: UserRole | string
  roles: string[]
  permissions?: string[]
  is_active: boolean
  is_admin?: boolean
  department_id?: string | null
  department_name?: string | null
  allowed_department_ids?: string[]
}

type PartialUser = Partial<User> | null | undefined

export function getUserRole(user: PartialUser): UserRole {
  const explicit = user?.role
  if (
    explicit === 'super_admin' ||
    explicit === 'admin' ||
    explicit === 'faculty_admin' ||
    explicit === 'collaborator'
  ) {
    return explicit
  }
  if (user?.username === 'superadmin' || user?.roles?.includes('super_admin')) {
    return 'super_admin'
  }
  if (user?.is_admin || user?.roles?.includes('admin')) {
    return 'admin'
  }
  if (user?.roles?.includes('faculty_admin')) {
    return 'faculty_admin'
  }
  return 'collaborator'
}

export function isSuperAdmin(user: PartialUser): boolean {
  return !!user && getUserRole(user) === 'super_admin'
}

export function isAdminUser(user: PartialUser): boolean {
  if (!user) return false
  const role = getUserRole(user)
  return role === 'super_admin' || role === 'admin'
}

export function isFacultyAdmin(user: PartialUser): boolean {
  return !!user && getUserRole(user) === 'faculty_admin'
}

export function isCollaborator(user: PartialUser): boolean {
  return !!user && getUserRole(user) === 'collaborator'
}

export function isFacultyOrAdmin(user: PartialUser): boolean {
  return isAdminUser(user) || isFacultyAdmin(user)
}

export function getAllowedDepartmentIds(user: PartialUser): string[] {
  if (!user) return []
  if (Array.isArray(user.allowed_department_ids)) {
    return user.allowed_department_ids
  }
  return user.department_id ? [user.department_id] : []
}

export function canManageArticle(
  user: PartialUser,
  article:
    | {
        author_id?: string | null
        author?: { id?: string } | null
        department_id?: string | null
      }
    | null
    | undefined
): boolean {
  if (!user || !article) return false
  if (isAdminUser(user)) return true
  if (isFacultyAdmin(user)) {
    return Boolean(
      article.department_id && getAllowedDepartmentIds(user).includes(article.department_id)
    )
  }
  const authorId = article.author_id || article.author?.id
  return Boolean(user.id && authorId === user.id)
}

interface AuthState {
  user: User | null
  token: string | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (user: User, token: string) => void
  logout: () => void
  setUser: (user: User | null) => void
  setToken: (token: string | null) => void
  setLoading: (isLoading: boolean) => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: false,

  login: (user, token) => {
    set({ user, token, isAuthenticated: true })
  },

  logout: () => {
    set({ user: null, token: null, isAuthenticated: false })
  },

  setUser: (user) => {
    set({ user })
  },

  setToken: (token) => {
    set({ token, isAuthenticated: !!token })
  },

  setLoading: (isLoading) => {
    set({ isLoading })
  },
}))
