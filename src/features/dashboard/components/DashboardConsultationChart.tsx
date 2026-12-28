import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card'
import { Skeleton } from '@/shared/components/ui/skeleton'
import type { DashboardConsultations } from '../types'

// =====================================================
// Chart config
// =====================================================

interface SegmentConfig {
  key: keyof Omit<DashboardConsultations, 'total'>
  label: string
  color: string
}

const SEGMENTS: SegmentConfig[] = [
  { key: 'new', label: 'New', color: '#3b82f6' },
  { key: 'contacted', label: 'Contacted', color: '#8b5cf6' },
  { key: 'consulting', label: 'Consulting', color: '#f97316' },
  { key: 'completed', label: 'Completed', color: '#22c55e' },
  { key: 'not_qualified', label: 'Not Qualified', color: '#94a3b8' },
]

// =====================================================
// Custom Tooltip
// =====================================================

interface TooltipPayloadEntry {
  name: string
  value: number
  payload: { name: string; value: number; color: string; total: number }
}

interface CustomTooltipProps {
  active?: boolean
  payload?: TooltipPayloadEntry[]
}

function ConsultationChartTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload?.length) return null

  const entry = payload[0]
  const percent = entry.payload.total > 0
    ? ((entry.value / entry.payload.total) * 100).toFixed(1)
    : '0'

  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-sm shadow-md">
      <div className="flex items-center gap-2">
        <span
          className="inline-block h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: entry.payload.color }}
        />
        <span className="font-medium">{entry.name}</span>
      </div>
      <div className="mt-1 text-muted-foreground">
        {entry.value.toLocaleString('vi-VN')} — {percent}%
      </div>
    </div>
  )
}

// =====================================================
// Component
// =====================================================

interface DashboardConsultationChartProps {
  data: DashboardConsultations
}

export function DashboardConsultationChart({ data }: DashboardConsultationChartProps) {
  const chartData = SEGMENTS.map((seg) => ({
    name: seg.label,
    value: data[seg.key],
    color: seg.color,
    total: data.total,
  }))

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Phân bố trạng thái tư vấn</CardTitle>
      </CardHeader>
      <CardContent>
        {/* Donut chart */}
        <div className="h-[250px] w-full relative">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={90}
                paddingAngle={2}
                strokeWidth={0}
              >
                {chartData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip content={<ConsultationChartTooltip />} />
            </PieChart>
          </ResponsiveContainer>

          {/* Center label */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="text-center">
              <span className="text-3xl font-black">{data.total.toLocaleString('vi-VN')}</span>
              <p className="text-[11px] text-muted-foreground">Tổng tư vấn</p>
            </div>
          </div>
        </div>

        {/* Legend */}
        <div className="mt-4 flex flex-wrap gap-3 justify-center">
          {SEGMENTS.map((seg) => (
            <div key={seg.key} className="flex items-center gap-1.5 text-xs">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: seg.color }}
              />
              <span className="text-muted-foreground">{seg.label}</span>
              <span className="font-semibold">{data[seg.key].toLocaleString('vi-VN')}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

// =====================================================
// Skeleton
// =====================================================

export function DashboardConsultationChartSkeleton() {
  return (
    <Card>
      <CardHeader className="pb-2">
        <Skeleton className="h-5 w-48" />
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-center py-8">
          <Skeleton className="h-[180px] w-[180px] rounded-full" />
        </div>
        <div className="mt-4 flex flex-wrap gap-3 justify-center">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-4 w-24" />
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
