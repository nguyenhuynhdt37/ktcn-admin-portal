import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, Loader2 } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card'
import { cn } from '@/lib/utils'
import { aiHubService, type AIModelType } from '../services/aiHubService'
import type { AISpendItem, AIUsage, SpendPeriod } from '../types'
import { apiErrorMessage } from '../utils/errors'
import { formatCost, formatNumber, taskLabel } from '../utils/labels'

const PERIODS: Record<SpendPeriod, { tab: string; label: string }> = {
  day: { tab: 'Ngày', label: '30 ngày gần nhất' },
  month: { tab: 'Tháng', label: '12 tháng gần nhất' },
  year: { tab: 'Năm', label: '5 năm gần nhất' },
  all: { tab: 'Tất cả', label: 'Toàn bộ lịch sử' },
}

function shortLabel(label: string, period: SpendPeriod) {
  const [year, month, day] = label.split('-')
  if (period === 'day') return `${day}/${month}`
  return period === 'month' ? `${month}/${year.slice(2)}` : year
}

function SpendChart({ items, period, byRequests }: { items: AISpendItem[]; period: SpendPeriod; byRequests: boolean }) {
  const value = (item: AISpendItem) => (byRequests ? item.total_requests : item.total_cost)
  const max = Math.max(...items.map(value), 0)
  // Tránh nhãn chồng nhau khi có nhiều cột
  const step = Math.ceil(items.length / 6)

  return (
    <div>
      <p className="text-xs text-muted-foreground">
        Cao nhất: {byRequests ? `${formatNumber(max)} cuộc gọi` : formatCost(max)}
      </p>
      <div className="mt-2 flex h-56 items-end gap-px border-b sm:gap-1">
        {items.map((item) => {
          const text = `${item.label}: ${formatCost(item.total_cost)}, ${formatNumber(item.total_requests)} cuộc gọi`
          return (
            <div
              key={item.label}
              role="img"
              tabIndex={0}
              aria-label={text}
              className="group relative flex h-full min-w-0 flex-1 items-end outline-none"
            >
              <div
                style={{ height: max > 0 ? `${(value(item) / max) * 100}%` : 0 }}
                className={cn(
                  'w-full rounded-t-sm bg-primary/70 group-hover:bg-primary group-focus-visible:bg-primary',
                  value(item) > 0 && 'min-h-0.5'
                )}
              />
              <span className="pointer-events-none absolute top-0 left-1/2 z-10 hidden w-max max-w-48 -translate-x-1/2 rounded-md border bg-popover px-2 py-1 text-xs text-popover-foreground shadow-md group-first:left-0 group-first:translate-x-0 group-last:right-0 group-last:left-auto group-last:translate-x-0 group-hover:block group-focus-visible:block">
                {text}
              </span>
            </div>
          )
        })}
      </div>
      <div className="mt-1 flex gap-px sm:gap-1" aria-hidden>
        {items.map((item, index) => (
          <span key={item.label} className="relative h-4 min-w-0 flex-1 text-xs text-muted-foreground">
            {(items.length - 1 - index) % step === 0 && (
              <span className="absolute right-0 whitespace-nowrap">{shortLabel(item.label, period)}</span>
            )}
          </span>
        ))}
      </div>
    </div>
  )
}

interface BreakdownRow extends AIUsage {
  key: string
  label: string
}

function Breakdown({ title, rows, totals }: { title: string; rows: BreakdownRow[]; totals: AIUsage }) {
  // Chưa có chi phí nào thì chia theo số cuộc gọi
  const byRequests = totals.total_cost === 0
  const total = byRequests ? totals.total_requests : totals.total_cost
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="max-h-80 space-y-3 overflow-y-auto">
          {rows.map((row) => {
            const percent = total ? ((byRequests ? row.total_requests : row.total_cost) / total) * 100 : 0
            return (
              <li key={row.key} className="space-y-1 text-sm">
                <div className="flex justify-between gap-3">
                  <span className="truncate" title={row.label}>
                    {row.label}
                  </span>
                  <span className="shrink-0 tabular-nums">{formatCost(row.total_cost)}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div className="h-full bg-primary/70" style={{ width: `${percent}%` }} />
                </div>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {percent.toFixed(1)}%, {formatNumber(row.total_requests)} cuộc gọi, {formatNumber(row.total_tokens)}{' '}
                  token
                </p>
              </li>
            )
          })}
        </ul>
      </CardContent>
    </Card>
  )
}

export function AISpendAnalytics({ modelType }: { modelType: AIModelType }) {
  const [period, setPeriod] = useState<SpendPeriod>('day')
  const { data, error, isLoading, isPlaceholderData } = useQuery({
    queryKey: ['ai-spend', modelType, period],
    queryFn: () => aiHubService.getAISpend(period, modelType),
    placeholderData: (previous) => previous,
  })

  const periodPicker = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-muted-foreground">{PERIODS[period].label}, theo giờ Việt Nam</p>
      <div className="flex gap-1 rounded-lg border bg-muted p-0.5" role="group" aria-label="Khoảng thời gian">
        {(Object.keys(PERIODS) as SpendPeriod[]).map((key) => (
          <Button
            key={key}
            size="sm"
            variant="ghost"
            className={cn(period === key && 'bg-background shadow-sm hover:bg-background')}
            aria-pressed={period === key}
            onClick={() => setPeriod(key)}
          >
            {PERIODS[key].tab}
          </Button>
        ))}
      </div>
    </div>
  )

  if (isLoading || !data) {
    return (
      <div className="space-y-6">
        {periodPicker}
        {error ? (
          <p className="py-12 text-center text-sm text-destructive">
            {apiErrorMessage(error, 'Không tải được thống kê.')}
          </p>
        ) : (
          <Loader2 className="mx-auto my-12 h-6 w-6 animate-spin text-primary" />
        )}
      </div>
    )
  }

  const { totals } = data
  const byRequests = totals.total_cost === 0
  const stats = [
    ['Tổng chi phí', formatCost(totals.total_cost)],
    ['Token đã dùng', formatNumber(totals.total_tokens)],
    ['Cuộc gọi', formatNumber(totals.total_requests)],
    ['Cuộc gọi lỗi', formatNumber(totals.failed_requests)],
  ]

  return (
    <div className={cn('space-y-6', isPlaceholderData && 'opacity-60')}>
      {periodPicker}
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border lg:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="bg-card p-4">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="mt-1 text-xl font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      {totals.unpriced_requests > 0 && (
        <p className="flex gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <span>
            {formatNumber(totals.unpriced_requests)} cuộc gọi dùng mô hình chưa có đơn giá nên chưa được cộng vào tổng
            chi phí. Superadmin nhập đơn giá ở tab Cấu hình của AI Management Hub.
          </span>
        </p>
      )}
      {totals.legacy_requests > 0 && (
        <p className="text-sm text-muted-foreground">
          Chi phí của {formatNumber(totals.legacy_requests)} cuộc gọi cũ là ước tính theo bảng giá trước đây.
        </p>
      )}

      {totals.total_requests === 0 ? (
        <p className="rounded-xl border border-dashed py-12 text-center text-sm text-muted-foreground">
          Chưa có cuộc gọi AI nào trong khoảng thời gian này.
        </p>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{byRequests ? 'Số cuộc gọi' : 'Chi phí'} theo thời gian</CardTitle>
            </CardHeader>
            <CardContent>
              <SpendChart items={data.time_series} period={period} byRequests={byRequests} />
            </CardContent>
          </Card>
          <div className="grid items-start gap-6 lg:grid-cols-3">
            <Breakdown
              title="Theo việc"
              totals={totals}
              rows={data.task_spend.map((row) => ({ ...row, key: row.task, label: taskLabel(row.task) ?? row.task }))}
            />
            <Breakdown
              title="Theo mô hình"
              totals={totals}
              rows={data.model_spend.map((row) => ({ ...row, key: row.model, label: row.model }))}
            />
            <Breakdown
              title="Theo người dùng"
              totals={totals}
              rows={data.user_spend.map((row) => ({
                ...row,
                key: row.user_id ?? `none:${row.username}`,
                label:
                  row.user_id || row.username === 'system'
                    ? row.full_name || row.username
                    : `${row.username} (${row.full_name?.toLowerCase()})`,
              }))}
            />
          </div>
        </>
      )}
    </div>
  )
}
