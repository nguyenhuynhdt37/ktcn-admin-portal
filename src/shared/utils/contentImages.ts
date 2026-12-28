/**
 * Count images in the content that readers cannot see: files on the author's own computer (pasted
 * from Word), Facebook links, which expire after a while, and paths of the previous website.
 */
export function countUnavailableImages(html: string): number {
  return [...html.matchAll(/<img\b[^>]*?\ssrc\s*=\s*["']([^"']*)/gi)].filter(([, src]) =>
    /^\s*(file:|\/data\/|https?:\/\/([\w-]+\.)*(fbcdn\.net|fbsbx\.com)\/)/i.test(src)
  ).length
}
