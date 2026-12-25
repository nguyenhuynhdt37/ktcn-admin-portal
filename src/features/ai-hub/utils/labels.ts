import type { AILogItem } from '../types'

export const TASK_LABELS: Record<string, string> = {
  chatbot: 'Chatbot',
  translation: 'Dịch bài',
  seo: 'Trợ lý SEO',
  playground: 'Playground',
  embedding: 'Embedding',
  connection_test: 'Kiểm tra kết nối',
  legacy: 'Chưa phân loại (cũ)',
}

export const taskLabel = (task: string | null) => TASK_LABELS[task ?? 'legacy'] ?? task

export const formatCost = (cost: number) => {
  if (cost === 0) return '$0'
  return cost >= 1 ? `$${cost.toFixed(2)}` : `$${cost.toFixed(5)}`
}

export const formatNumber = (value: number) => value.toLocaleString('vi-VN')

/** Không hiện $0 cho cuộc gọi chưa có đơn giá. */
export const logCost = (log: Pick<AILogItem, 'cost' | 'cost_source'>) =>
  log.cost_source === 'none' ? 'Chưa có giá' : formatCost(log.cost ?? 0)

export const COST_SOURCE_LABELS: Record<string, string> = {
  provider: 'Do nhà cung cấp trả về',
  price_table: 'Tính theo đơn giá đã nhập',
  none: 'Mô hình chưa có đơn giá',
  legacy: 'Ước tính theo bảng giá cũ',
}
