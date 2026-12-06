import { z } from 'zod'
import type {
  SiteSettings,
  SpecialEffectConfig,
  SpecialEffectType,
  ThemePreset,
} from '@/features/settings/types'

export const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/

export const THEME_PRESET_OPTIONS: {
  value: Exclude<ThemePreset, 'custom'>
  label: string
  color: string
  dark: string
  soft: string
}[] = [
  { value: 'red', label: 'Đỏ đô (Mặc định)', color: '#860012', dark: '#5a000c', soft: '#f8eeee' },
  { value: 'wine', label: 'Đỏ rượu vang', color: '#6d1139', dark: '#470a24', soft: '#f7edf1' },
  { value: 'copper', label: 'Nâu đồng', color: '#7b3a10', dark: '#522408', soft: '#f7efe8' },
  { value: 'vinh', label: 'Xanh Vinh', color: '#0b4f9c', dark: '#073a75', soft: '#ebf2fa' },
  { value: 'green', label: 'Xanh lục thẫm', color: '#1d5a46', dark: '#12392c', soft: '#eaf3ef' },
  { value: 'charcoal', label: 'Xám than', color: '#3b3436', dark: '#231f20', soft: '#f1eeee' },
]

export const SPECIAL_EFFECT_PRESETS: Record<
  SpecialEffectType,
  {
    label: string
    badge: string
    summary: string
    defaultTitleVi: string
    defaultTitleEn: string
    defaultMessageVi: string
    defaultMessageEn: string
  }
> = {
  tet: {
    label: 'Tết Nguyên Đán & Xuân mới',
    badge: 'Hoa đào · Hoa mai',
    summary: 'Hoa đào, hoa mai rơi nhẹ trên nền cùng điểm nhấn ở logo.',
    defaultTitleVi: 'Chúc Mừng Năm Mới — Xuân An Khang Thịnh Vượng',
    defaultTitleEn: 'Happy Lunar New Year — Prosperity & Peace',
    defaultMessageVi:
      'Trường Kỹ thuật và Công nghệ – Trường Đại học Vinh kính chúc Quý Thầy Cô, Sinh viên và Đối tác một năm mới Sức khỏe, Hạnh phúc và Thành công.',
    defaultMessageEn:
      'College of Engineering and Technology – Vinh University wishes Faculty, Students and Partners a joyful and prosperous New Year.',
  },
  noel: {
    label: 'Giáng sinh / Noel',
    badge: 'Cây thông · Tuyết rơi',
    summary: 'Cây thông sáng đèn ở góc logo, tuyết rơi và lời chúc chạy ngang.',
    defaultTitleVi: 'Chúc Mừng Giáng Sinh An Lành & Năm Mới Hạnh Phúc',
    defaultTitleEn: 'Merry Christmas & Happy New Year',
    defaultMessageVi:
      'Kính chúc Quý Thầy Cô và các bạn Sinh viên một mùa Giáng sinh ấm áp, bình an và tràn đầy niềm vui.',
    defaultMessageEn:
      'Wishing our Faculty and Students a warm, peaceful and joyful holiday season.',
  },
  teachers_day: {
    label: 'Ngày Nhà giáo Việt Nam 20/11',
    badge: 'Tri ân Thầy Cô',
    summary: 'Cánh hoa & ánh sáng tri ân trang trọng tôn vinh nghề giáo.',
    defaultTitleVi: 'Chào Mừng Ngày Nhà Giáo Việt Nam 20/11',
    defaultTitleEn: "Happy Vietnamese Teachers' Day 20/11",
    defaultMessageVi:
      'Trân trọng tri ân các thế hệ Nhà giáo Trường Kỹ thuật và Công nghệ – Trường Đại học Vinh vì sự nghiệp trồng người cao quý.',
    defaultMessageEn:
      'With deepest gratitude to generations of Educators at the College of Engineering and Technology – Vinh University.',
  },
  celebration: {
    label: 'Kỷ niệm / Thành lập trường / Quốc khánh',
    badge: 'Ánh sao chúc mừng',
    summary: 'Ánh sao nhẹ nhàng trên nền và logo cho các sự kiện kỷ niệm.',
    defaultTitleVi: 'Nhiệt Liệt Chào Mừng Sự Kiện Kỷ Niệm Trọng Đại',
    defaultTitleEn: 'Celebrating Our Milestone Anniversary',
    defaultMessageVi:
      'Tự hào truyền thống xây dựng, đổi mới và phát triển bền vững của Trường Kỹ thuật và Công nghệ – Trường Đại học Vinh.',
    defaultMessageEn:
      'Proudly celebrating the tradition of excellence and innovation at the College of Engineering and Technology – Vinh University.',
  },
}

export const SHORTCUT_ICON_OPTIONS = [
  { value: 'calendar', label: 'Lịch' },
  { value: 'mail', label: 'Thư điện tử' },
  { value: 'file-text', label: 'Văn bản' },
  { value: 'book-open', label: 'Sách / Bài giảng' },
  { value: 'briefcase', label: 'Việc làm' },
  { value: 'message-circle', label: 'Hỏi đáp' },
  { value: 'graduation-cap', label: 'Đào tạo' },
  { value: 'users', label: 'Con người' },
  { value: 'download', label: 'Tải về' },
  { value: 'link', label: 'Liên kết' },
]

const footerLinkSchema = z.object({
  label_vi: z.string().trim().min(1, 'Nhập nhãn tiếng Việt').max(150),
  label_en: z.string().trim().min(1, 'Nhập nhãn tiếng Anh').max(150),
  href: z.string().trim().min(1, 'Nhập đường dẫn').max(500),
  open_in_new_tab: z.boolean(),
})

const homeShortcutSchema = footerLinkSchema.extend({
  icon: z.string().trim().min(1).max(40),
})

function isCalendarDate(value: string): boolean {
  if (!value) return true
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

const decorationKeySchema = z
  .string()
  // Check controls before trimming so pasted newline/tab values are not normalized into valid keys.
  // eslint-disable-next-line no-control-regex
  .refine((value) => !/[\x00-\x1f\x7f]/.test(value), 'Ảnh trang trí không hợp lệ')
  .transform((value) => value.trim())
  .refine(
    (value) =>
      value.length <= 512 &&
      (!value ||
        (/^[A-Za-z0-9._/-]+$/.test(value) &&
          !value.startsWith('/') &&
          !value.split('/').some((part) => ['', '.', '..'].includes(part)))),
    'Ảnh trang trí không hợp lệ'
  )
  .transform((value) => value || null)
  .nullable()

const specialEffectSchema = z
  .object({
    mode: z.enum(['off', 'manual', 'scheduled']),
    auto_holiday: z.boolean(),
    effect_type: z.enum(['tet', 'noel', 'teachers_day', 'celebration']),
    intensity: z.enum(['subtle', 'normal']),
    home_only: z.boolean(),
    show_greeting_banner: z.boolean(),
    greeting_title_vi: z.string().max(200),
    greeting_title_en: z.string().max(200),
    greeting_message_vi: z.string().max(500),
    greeting_message_en: z.string().max(500),
    start_date: z.string().refine(isCalendarDate, 'Chọn ngày hợp lệ (YYYY-MM-DD)').nullable(),
    end_date: z.string().refine(isCalendarDate, 'Chọn ngày hợp lệ (YYYY-MM-DD)').nullable(),
    logo_decorations: z
      .object({
        tet: decorationKeySchema.optional(),
        noel: decorationKeySchema.optional(),
        teachers_day: decorationKeySchema.optional(),
        celebration: decorationKeySchema.optional(),
      })
      .strict()
      .optional(),
  })
  .refine(
    (val) => val.mode !== 'scheduled' || val.auto_holiday || !!val.start_date || !!val.end_date,
    {
      message: 'Chọn ít nhất một ngày hoặc bật tự nhận diện ngày lễ',
      path: ['start_date'],
    }
  )
  .refine(
    (val) => {
      if (val.start_date && val.end_date) {
        return val.end_date >= val.start_date
      }
      return true
    },
    {
      message: 'Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu',
      path: ['end_date'],
    }
  )

export const siteSettingsSchema = z.object({
  theme_preset: z.enum(['red', 'wine', 'copper', 'vinh', 'green', 'charcoal', 'custom']),
  custom_theme_color: z
    .string()
    .trim()
    .regex(HEX_COLOR_REGEX, 'Mã màu HEX phải đúng định dạng #RRGGBB (ví dụ: #860012)'),
  special_effect: specialEffectSchema,
  header_logo_width: z.number().int().min(80).max(600),
  header_logo_height: z.number().int().min(24).max(120),
  header_logo_object_key: z.string().nullable().optional(),
  footer_logo_object_key: z.string().nullable().optional(),
  fanpage_image_object_key: z.string().nullable().optional(),
  logo_alt_vi: z.string().trim().min(1, 'Bắt buộc').max(255),
  logo_alt_en: z.string().trim().min(1, 'Bắt buộc').max(255),
  college_name_vi: z.string().trim().min(1, 'Bắt buộc').max(255),
  college_name_en: z.string().trim().min(1, 'Bắt buộc').max(255),
  address_vi: z.string().trim().min(1, 'Bắt buộc').max(500),
  address_en: z.string().trim().min(1, 'Bắt buộc').max(500),
  phone: z.string().trim().max(100),
  email: z.string().trim().max(255),
  website: z.string().trim().max(255),
  responsible_officer_vi: z.string().trim().max(255),
  responsible_officer_en: z.string().trim().max(255),
  facebook_url: z.string().trim().max(500),
  messenger_url: z.string().trim().max(500),
  copyright_vi: z.string().trim().max(500),
  copyright_en: z.string().trim().max(500),
  developer_name: z.string().trim().max(150),
  developer_url: z.string().trim().max(500),
  quick_links: z.array(footerLinkSchema),
  external_links: z.array(footerLinkSchema),
  home_shortcuts: z.array(homeShortcutSchema).max(12, 'Tối đa 12 lối tắt'),
})

export type SettingsFormValues = z.infer<typeof siteSettingsSchema>

export function defaultSpecialEffect(): SpecialEffectConfig {
  return {
    mode: 'off',
    auto_holiday: false,
    effect_type: 'tet',
    intensity: 'subtle',
    home_only: false,
    show_greeting_banner: true,
    greeting_title_vi: '',
    greeting_title_en: '',
    greeting_message_vi: '',
    greeting_message_en: '',
    start_date: null,
    end_date: null,
    logo_decorations: {},
  }
}

export function toSettingsFormDefaults(data: SiteSettings): SettingsFormValues {
  const fx = { ...defaultSpecialEffect(), ...(data.special_effect || {}) }
  return {
    theme_preset: data.theme_preset || 'red',
    custom_theme_color: HEX_COLOR_REGEX.test(data.custom_theme_color || '')
      ? (data.custom_theme_color as string)
      : '#860012',
    special_effect: {
      ...fx,
      start_date: fx.start_date || null,
      end_date: fx.end_date || null,
      logo_decorations: { ...fx.logo_decorations },
    },
    header_logo_width: data.header_logo_width || 320,
    header_logo_height: data.header_logo_height || 56,
    header_logo_object_key: data.header_logo_object_key,
    footer_logo_object_key: data.footer_logo_object_key,
    fanpage_image_object_key: data.fanpage_image_object_key,
    logo_alt_vi: data.logo_alt_vi,
    logo_alt_en: data.logo_alt_en,
    college_name_vi: data.college_name_vi,
    college_name_en: data.college_name_en,
    address_vi: data.address_vi,
    address_en: data.address_en,
    phone: data.phone,
    email: data.email,
    website: data.website,
    responsible_officer_vi: data.responsible_officer_vi,
    responsible_officer_en: data.responsible_officer_en,
    facebook_url: data.facebook_url,
    messenger_url: data.messenger_url,
    copyright_vi: data.copyright_vi,
    copyright_en: data.copyright_en,
    developer_name: data.developer_name,
    developer_url: data.developer_url,
    quick_links: data.quick_links,
    external_links: data.external_links,
    home_shortcuts: data.home_shortcuts ?? [],
  }
}
