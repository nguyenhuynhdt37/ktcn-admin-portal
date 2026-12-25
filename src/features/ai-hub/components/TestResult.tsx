import { CheckCircle2, XCircle } from 'lucide-react'
import type { ConnectionTestResult } from '../types'

export function TestResult({ result }: { result: ConnectionTestResult }) {
  const Icon = result.ok ? CheckCircle2 : XCircle
  return (
    <p
      role="status"
      className={`flex items-start gap-2 text-sm ${
        result.ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-destructive'
      }`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <span>
        {result.message}
        {result.ok && ` (${(result.latency_ms / 1000).toFixed(1)} giây)`}
      </span>
    </p>
  )
}
