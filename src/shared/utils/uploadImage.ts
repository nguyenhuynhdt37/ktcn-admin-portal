/** Cạnh dài tối đa của ảnh gửi lên: đủ nét cho banner tràn màn hình. */
export const MAX_IMAGE_EDGE = 1920
/** Ảnh đại diện chỉ hiện ở khung nhỏ. */
export const AVATAR_IMAGE_EDGE = 1000
/** Ảnh vừa khung và nhẹ hơn mức này thì gửi nguyên bản. */
const SMALL_ENOUGH_BYTES = 300 * 1024
const QUALITY = 0.85

/** File đã xử lý, để lần gửi lại sau khi làm mới phiên đăng nhập không nén thêm lần nữa. */
const prepared = new WeakSet<Blob>()

/** Kích thước sau khi thu nhỏ, giữ tỉ lệ và không bao giờ phóng to. */
export function fitWithin(width: number, height: number, maxEdge: number) {
  const scale = Math.min(1, maxEdge / Math.max(width, height))
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}

export function renameForType(name: string, type: string): string {
  const extension = { 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/png': 'png' }[type]
  return extension ? `${name.replace(/\.[^/.]+$/, '')}.${extension}` : name
}

/** PNG động mất chuyển động nếu vẽ lại, nên phải giữ nguyên. */
async function isAnimatedPng(file: Blob): Promise<boolean> {
  return new TextDecoder('latin1').decode(await file.arrayBuffer()).includes('acTL')
}

/**
 * Thu nhỏ ảnh JPEG/PNG trước khi gửi. PNG chuyển sang WebP để giữ nền trong suốt.
 * Các loại khác (SVG, GIF, WebP, PDF...) và ảnh không đọc được thì trả về nguyên bản để máy chủ kiểm tra.
 */
export async function shrinkImage(file: File, maxEdge = MAX_IMAGE_EDGE): Promise<File> {
  if (prepared.has(file) || !['image/jpeg', 'image/png'].includes(file.type)) return file
  let bitmap: ImageBitmap | undefined
  try {
    if (file.type === 'image/png' && (await isAnimatedPng(file))) return file
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const size = fitWithin(bitmap.width, bitmap.height, maxEdge)
    if (size.width === bitmap.width && size.height === bitmap.height && file.size <= SMALL_ENOUGH_BYTES) return file

    const canvas = document.createElement('canvas')
    canvas.width = size.width
    canvas.height = size.height
    const context = canvas.getContext('2d')
    if (!context) return file
    context.imageSmoothingQuality = 'high'
    context.drawImage(bitmap, 0, 0, size.width, size.height)
    const outputType = file.type === 'image/png' ? 'image/webp' : 'image/jpeg'
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, outputType, QUALITY))
    if (!blob || blob.size >= file.size) return file

    // Trình duyệt không hỗ trợ WebP sẽ trả về PNG, nên lấy loại thật của kết quả.
    const smaller = new File([blob], renameForType(file.name, blob.type), {
      type: blob.type,
      lastModified: file.lastModified,
    })
    prepared.add(smaller)
    return smaller
  } catch {
    return file
  } finally {
    bitmap?.close()
  }
}
