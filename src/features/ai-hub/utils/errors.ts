import { toast } from 'sonner'

function validationDetail(error: unknown): string | undefined {
  const apiError = (error as ErrorWithResponse)?.response?.data?.error
  if (apiError?.code !== 'VALIDATION_ERROR') return undefined
  const first = Object.values(apiError.details ?? {}).find((value) => typeof value === 'string')
  return first && `Dữ liệu chưa hợp lệ: ${String(first).replace(/^Value error, /, '')}`
}

export function apiErrorMessage(error: unknown, fallback: string): string {
  return validationDetail(error) ?? ((error as ErrorWithResponse)?.response?.data?.error?.message || fallback)
}

/** httpClient đã hiện thông báo lỗi chung; ở đây chỉ nói thêm ô nào chưa hợp lệ. */
export function showValidationDetail(error: unknown) {
  const detail = validationDetail(error)
  if (detail) toast.error(detail)
}

interface ErrorWithResponse {
  response?: { data?: { error?: { code?: string; message?: string; details?: Record<string, unknown> } } }
}
