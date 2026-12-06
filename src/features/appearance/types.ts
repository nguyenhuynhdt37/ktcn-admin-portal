import { z } from 'zod'
import { chromeLayoutSchema } from './schema.ts'
import type { SiteSettings } from '@/features/settings/types'
export type ChromeContactInfo = Pick<
  SiteSettings,
  'address_vi' | 'address_en' | 'phone' | 'email' | 'website' | 'facebook_url'
>
export type { ChromeBlock, ChromeLayout, ChromeRow, ChromeSlot } from './schema'
export type { ChromeZone, BlockType, RowKind } from './operations'
export const chromeStateSchema = z
  .object({
    slot: z.enum(['header', 'footer']),
    revision: z.number().int().min(0),
    draft: chromeLayoutSchema.nullable(),
    published: chromeLayoutSchema.nullable(),
    published_version: z.number().int().positive().nullable(),
    default_layout: chromeLayoutSchema,
    versions: z
      .array(
        z
          .object({
            version: z.number().int().positive(),
            published_at: z.string(),
            published_by: z.string(),
            layout: chromeLayoutSchema,
          })
          .strict()
      )
      .max(20),
    updated_at: z.string().nullable(),
    updated_by: z.string().nullable(),
  })
  .strict()
  .refine((s) =>
    [s.draft, s.published, s.default_layout, ...s.versions.map((v) => v.layout)].every(
      (l) => !l || l.slot === s.slot
    )
  )
export type ChromeState = z.infer<typeof chromeStateSchema>
