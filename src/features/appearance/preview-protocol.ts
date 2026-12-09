import { z } from 'zod'
export const PREVIEW_SOURCE = 'ktcn-chrome-preview'
const blockId = z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/)
const renderedLink = z.object({
  label: z.string().min(1).max(255),
  href: z.string().max(500),
}).strict()
export type RenderedLink = z.infer<typeof renderedLink>
const messageSchema = z.discriminatedUnion('type', [
  z.object({ source: z.literal(PREVIEW_SOURCE), type: z.literal('ready') }).strict(),
  z
    .object({
      source: z.literal(PREVIEW_SOURCE),
      type: z.literal('select'),
      blockId,
    })
    .strict(),
  z.object({
    source: z.literal(PREVIEW_SOURCE),
    type: z.literal('content'),
    blockId,
    links: z.array(renderedLink).max(30),
  }).strict(),
  z
    .object({
      source: z.literal(PREVIEW_SOURCE),
      type: z.literal('height'),
      height: z.number().finite().int().min(0).max(100000),
    })
    .strict(),
  z
    .object({
      source: z.literal(PREVIEW_SOURCE),
      type: z.literal('rejected'),
      reason: z.string().max(2000),
    })
    .strict(),
])
export function validatePreviewMessage(
  event: { origin: string; source: unknown; data: unknown },
  frame: unknown,
  origin: string
) {
  if (!frame || event.source !== frame || event.origin !== origin) return null
  const result = messageSchema.safeParse(event.data)
  return result.success ? result.data : null
}
