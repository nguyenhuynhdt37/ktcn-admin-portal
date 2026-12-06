import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'node:test'
import {
  canManageArticle,
  getAllowedDepartmentIds,
} from '../src/stores/authStore.ts'
import {
  siteSettingsSchema,
  toSettingsFormDefaults,
} from '../src/features/appearance/tabs/settingsFormSchema.ts'

test('faculty_admin cannot manage own-authored articles outside allowed_department_ids', () => {
  const facultyUser = {
    id: 'user-fac-cntt',
    role: 'faculty_admin',
    roles: ['faculty_admin'],
    department_id: 'dept-cntt',
    allowed_department_ids: ['dept-cntt', 'dept-ktpm'],
  }

  // Own faculty & sub-department articles are allowed
  assert.equal(
    canManageArticle(facultyUser, {
      author_id: 'other-author',
      department_id: 'dept-cntt',
    }),
    true
  )
  assert.equal(
    canManageArticle(facultyUser, {
      author_id: 'other-author',
      department_id: 'dept-ktpm',
    }),
    true
  )

  // Articles authored by the faculty_admin themselves without department or in another faculty are blocked
  assert.equal(
    canManageArticle(facultyUser, {
      author_id: 'user-fac-cntt',
      department_id: null,
    }),
    false
  )
  assert.equal(
    canManageArticle(facultyUser, {
      author_id: 'user-fac-cntt',
      department_id: 'dept-dien',
    }),
    false
  )

  // Explicit empty allowed_department_ids (e.g. deactivated root department) does not fall back to department_id
  const deactivatedFacultyUser = {
    ...facultyUser,
    allowed_department_ids: [],
  }
  assert.deepEqual(getAllowedDepartmentIds(deactivatedFacultyUser), [])
  assert.equal(
    canManageArticle(deactivatedFacultyUser, {
      author_id: 'user-fac-cntt',
      department_id: 'dept-cntt',
    }),
    false
  )
})

test('collaborator can only manage own articles while admin manages all', () => {
  const collab = {
    id: 'user-collab-1',
    role: 'collaborator',
    roles: ['collaborator'],
  }
  const admin = {
    id: 'user-admin-1',
    role: 'admin',
    roles: ['admin'],
    is_admin: true,
  }

  assert.equal(
    canManageArticle(collab, { author_id: 'user-collab-1', department_id: null }),
    true
  )
  assert.equal(
    canManageArticle(collab, { author_id: 'user-collab-2', department_id: null }),
    false
  )
  assert.equal(
    canManageArticle(admin, { author_id: 'user-collab-2', department_id: 'dept-dien' }),
    true
  )
})

test('AppearancePage updates form in-place on save without remounting AppearanceWorkspace or BuilderSession', () => {
  const source = readFileSync(
    resolve(import.meta.dirname, '../src/features/appearance/AppearancePage.tsx'),
    'utf8'
  )

  // AppearanceWorkspace must NOT be keyed on settingsQuery.data (which would unmount HeaderFooterTab & BuilderSession)
  assert.equal(
    /AppearanceWorkspace[\s\S]{0,160}key=/.test(source),
    false,
    'AppearanceWorkspace must not use a dynamic React key that remounts BuilderSession on save'
  )
  assert.equal(source.includes('saveMutation.mutateAsync'), true)
  assert.equal(source.includes('form.reset(toSettingsFormDefaults(updated))'), true)
  assert.equal(source.includes('refetchOnWindowFocus: false'), true)

  // Verify settings form defaults round-trip cleanly on save response
  const defaults = toSettingsFormDefaults({
    logo_alt_vi: 'Trường Kỹ thuật và Công nghệ',
    logo_alt_en: 'College of Engineering and Technology',
    college_name_vi: 'Trường Kỹ thuật và Công nghệ',
    college_name_en: 'College of Engineering and Technology',
    address_vi: '182 Lê Duẩn, Vinh',
    address_en: '182 Le Duan, Vinh',
    phone: '02383855452',
    email: 'ktcn@vinhuni.edu.vn',
    website: 'https://ktcn.vinhuni.edu.vn',
    responsible_officer_vi: 'Ban Biên tập',
    responsible_officer_en: 'Editorial Board',
    facebook_url: 'https://facebook.com/cet.vinhuni',
    messenger_url: '',
    copyright_vi: '© 2026 CET',
    copyright_en: '© 2026 CET',
    developer_name: 'CET IT',
    developer_url: 'https://ktcn.vinhuni.edu.vn',
    theme_preset: 'custom',
    custom_theme_color: '#1d5a46',
    special_effect: {
      mode: 'scheduled',
      auto_holiday: true,
      effect_type: 'tet',
      intensity: 'subtle',
      home_only: false,
      show_greeting_banner: true,
      greeting_title_vi: 'Chúc mừng năm mới',
      greeting_title_en: 'Happy New Year',
      greeting_message_vi: 'An khang thịnh vượng',
      greeting_message_en: 'Prosperity and peace',
      start_date: '2027-02-01',
      end_date: '2027-02-10',
    },
    quick_links: [],
    external_links: [],
    home_shortcuts: [],
    footer_builder: null,
    header_logo_object_key: null,
    footer_logo_object_key: null,
    fanpage_image_object_key: null,
    header_logo_width: 320,
    header_logo_height: 56,
  })
  const parsed = siteSettingsSchema.safeParse(defaults)
  assert.equal(parsed.success, true)
})
