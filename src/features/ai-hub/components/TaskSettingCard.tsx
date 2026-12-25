import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, Loader2 } from 'lucide-react'
import dayjs from 'dayjs'
import { toast } from 'sonner'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/components/ui/card'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select'
import { aiConfigService } from '../services/aiConfigService'
import type { AIConfig, AIConnection, ConnectionTestResult, TaskSetting, TaskSettingPayload } from '../types'
import { showValidationDetail } from '../utils/errors'
import { ModelCombobox } from './ModelCombobox'
import { TestResult } from './TestResult'

const ENV_VALUE = 'env'

const COPY = {
  chatbot: { title: 'Chatbot trên website', description: 'Trả lời khách truy cập website.' },
  translation: {
    title: 'Dịch bài sang tiếng Anh',
    description: 'Nút dịch tự động trong các form. Trợ lý SEO dùng chung thiết lập này.',
  },
}

interface TaskSettingCardProps {
  setting: TaskSetting
  connections: AIConnection[]
  gatewayModels: string[]
}

export function TaskSettingCard({ setting, connections, gatewayModels }: TaskSettingCardProps) {
  const queryClient = useQueryClient()
  const id = `ai-task-${setting.task}`
  const [connectionId, setConnectionId] = useState(setting.connection_id)
  const [model, setModel] = useState(setting.model)
  const [temperature, setTemperature] = useState(setting.temperature?.toString() ?? '')
  const [maxTokens, setMaxTokens] = useState(setting.max_output_tokens?.toString() ?? '')
  const [result, setResult] = useState<ConnectionTestResult | null>(null)

  const { data: models = [], isFetching, error } = useQuery({
    queryKey: ['ai-connection-models', connectionId],
    queryFn: () => aiConfigService.listModels(connectionId!),
    enabled: connectionId !== null,
    retry: false,
    staleTime: 5 * 60_000,
  })

  const payload: TaskSettingPayload = {
    connection_id: connectionId,
    model,
    temperature: temperature === '' ? null : Number(temperature),
    max_output_tokens: maxTokens === '' ? null : Number(maxTokens),
  }
  const isDirty =
    payload.connection_id !== setting.connection_id ||
    payload.model !== setting.model ||
    payload.temperature !== setting.temperature ||
    payload.max_output_tokens !== setting.max_output_tokens

  const applyConfig = (config: AIConfig, message: string) => {
    toast.success(message)
    queryClient.setQueryData(['ai-config'], config)
    queryClient.invalidateQueries({ queryKey: ['ai-settings'] })
    queryClient.invalidateQueries({ queryKey: ['ai-prices'] })
  }
  const save = useMutation({
    mutationFn: () => aiConfigService.saveTask(setting.task, payload),
    onSuccess: (config) => applyConfig(config, `Đã lưu thiết lập ${setting.label}.`),
    onError: showValidationDetail,
  })
  const reset = useMutation({
    mutationFn: () => aiConfigService.resetTask(setting.task),
    onSuccess: (config) => applyConfig(config, `${setting.label} đã quay về cấu hình .env.`),
    onError: showValidationDetail,
  })
  const test = useMutation({
    mutationFn: () => aiConfigService.testTask(setting.task, payload),
    onMutate: () => setResult(null),
    onSuccess: (data) => {
      setResult(data)
      if (connectionId) queryClient.invalidateQueries({ queryKey: ['ai-config'] })
    },
    onError: showValidationDetail,
  })
  const isBusy = save.isPending || reset.isPending || test.isPending

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2 text-base">
          {COPY[setting.task].title}
          {!setting.configured && <Badge variant="secondary">Đang theo .env</Badge>}
        </CardTitle>
        <CardDescription>{COPY[setting.task].description}</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            save.mutate()
          }}
        >
          {setting.last_call_ok === false && (
            <div className="flex gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span className="min-w-0 break-words">
                Cuộc gọi gần nhất bị lỗi lúc {dayjs(setting.last_call_at).format('HH:mm DD/MM')}:{' '}
                {setting.last_call_message}
              </span>
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor={`${id}-connection`}>Kết nối</Label>
            <Select
              value={connectionId ?? ENV_VALUE}
              onValueChange={(value) => {
                const next = value === ENV_VALUE ? null : value
                setConnectionId(next)
                // Tên mô hình của nhà cung cấp cũ không dùng được ở nhà cung cấp mới.
                setModel(next === setting.connection_id ? setting.model : next === null ? setting.env_model : '')
                setResult(null)
              }}
            >
              <SelectTrigger id={`${id}-connection`} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ENV_VALUE}>Cổng mặc định (.env)</SelectItem>
                {connections.map((connection) => (
                  <SelectItem key={connection.id} value={connection.id} disabled={!connection.is_enabled}>
                    {connection.name}
                    {!connection.is_enabled && ' (đang tắt)'}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor={`${id}-model`}>Mô hình</Label>
            <ModelCombobox
              id={`${id}-model`}
              value={model}
              onChange={(value) => {
                setModel(value)
                setResult(null)
              }}
              models={connectionId === null ? gatewayModels : models}
              isLoading={isFetching}
              hint={error ? 'Không tải được danh sách. Hãy nhập tên mô hình.' : undefined}
            />
          </div>
          <details className="group rounded-md border px-3 py-2">
            <summary className="cursor-pointer text-sm font-medium">Nâng cao</summary>
            <div className="grid gap-4 pt-3 pb-1 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor={`${id}-temperature`}>Độ sáng tạo (temperature)</Label>
                <Input
                  id={`${id}-temperature`}
                  type="number"
                  min={0}
                  max={2}
                  step={0.1}
                  placeholder="Không gửi"
                  value={temperature}
                  onChange={(event) => setTemperature(event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor={`${id}-tokens`}>Giới hạn token trả lời</Label>
                <Input
                  id={`${id}-tokens`}
                  type="number"
                  min={10}
                  max={32000}
                  placeholder="Mặc định"
                  value={maxTokens}
                  onChange={(event) => setMaxTokens(event.target.value)}
                />
              </div>
              <p className="text-xs text-muted-foreground sm:col-span-2">
                Mô hình suy luận tính cả phần suy nghĩ vào giới hạn token. Nếu câu trả lời bị rỗng, hãy tăng giới
                hạn. Một số mô hình không nhận temperature, khi đó để trống ô này.
              </p>
            </div>
          </details>
          {result && <TestResult result={result} />}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={isBusy || !model || (!isDirty && setting.configured)}>
              {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Lưu
            </Button>
            <Button type="button" variant="outline" disabled={isBusy || !model} onClick={() => test.mutate()}>
              {test.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Gọi thử
            </Button>
            {setting.configured && (
              <Button type="button" variant="ghost" disabled={isBusy} onClick={() => reset.mutate()}>
                Dùng lại .env
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
