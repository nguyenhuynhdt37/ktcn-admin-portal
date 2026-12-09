import type { FacultyPermission } from '@/stores/authStore'

export type UserRoleCode = 'super_admin' | 'admin' | 'faculty_admin' | 'collaborator'

export interface RoleData {
  id: string
  name: string
  code: string
}

export interface UserAvatar {
  id: string
  name: string
  object_key: string
  thumbnail_key: string | null
  mime_type: string
  size: number
}

export interface UserData {
  id: string
  username: string
  email: string
  full_name: string
  avatar_url?: string | null
  is_active: boolean
  is_admin?: boolean
  role?: UserRoleCode | string
  roles?: (RoleData | string)[]
  department_id?: string | null
  department_name?: string | null
  created_at: string
}

export interface UserDetail {
  id: string
  username: string
  email: string
  phone: string | null
  full_name: string
  bio: string | null
  title?: string | null
  department?: string | null
  department_id?: string | null
  department_name?: string | null
  avatar_id: string | null
  can_manage_programs?: boolean
  article_category_ids?: string[] | null
  faculty_permissions?: FacultyPermission[] | null
  avatar?: UserAvatar | null
  avatar_url?: string | null
  is_active: boolean
  is_admin?: boolean
  role?: UserRoleCode | string
  created_at: string
  updated_at?: string | null
  roles?: (RoleData | string)[]
}

export interface UserCreatePayload {
  username: string
  email: string
  password?: string
  full_name: string
  phone?: string | null
  bio?: string | null
  title?: string | null
  department?: string | null
  department_id?: string | null
  can_manage_programs?: boolean
  article_category_ids?: string[] | null
  faculty_permissions?: FacultyPermission[] | null
  role?: UserRoleCode
  avatar_id?: string | null
  role_ids?: string[]
  is_active?: boolean
}
