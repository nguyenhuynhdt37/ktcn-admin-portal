import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ExternalLink, Loader2, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/shared/components/ui/sheet'
import { cn } from '@/lib/utils'
import { aiConfigService } from '../services/aiConfigService'
import type {
  AIConnection,
  ApiStyle,
  ConnectionDraft,
  ConnectionPayload,
  ConnectionTestResult,
  ProviderPreset,
  TokenParam,
} from '../types'
import { showValidationDetail } from '../utils/errors'
import { ModelCombobox } from './ModelCombobox'
import { TestResult } from './TestResult'

const CUSTOM = 'custom'

interface ConnectionSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  presets: ProviderPreset[]
  /** Bỏ trống khi thêm mới */
  connection?: AIConnection
  canStoreKeys: boolean
}

export function ConnectionSheet({ open, onOpenChange, ...props }: ConnectionSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <ConnectionForm {...props} onClose={() => onOpenChange(false)} />
      </SheetContent>
    </Sheet>
  )
}

type ConnectionFormProps = Omit<ConnectionSheetProps, 'open' | 'onOpenChange'> & { onClose: () => void }

function ConnectionForm({ presets, connection, canStoreKeys, onClose }: ConnectionFormProps) {
  const queryClient = useQueryClient()
  const [provider, setProvider] = useState(connection?.provider ?? '')
  const [name, setName] = useState(connection?.name ?? '')
  const [baseUrl, setBaseUrl] = useState(connection?.base_url ?? '')
  const [apiStyle, setApiStyle] = useState<ApiStyle>(connection?.api_style ?? 'openai')
  const [tokenParam, setTokenParam] = useState<TokenParam>(connection?.token_param ?? 'max_tokens')
  const [apiKey, setApiKey] = useState('')
  const [model, setModel] = useState('')
  const [result, setResult] = useState<ConnectionTestResult | null>(null)

  const preset = presets.find((item) => item.code === provider)
  const isCustom = provider === CUSTOM
  const isEndpointChanged =
    isCustom &&
    !!connection &&
    (baseUrl !== connection.base_url || apiStyle !== connection.api_style || tokenParam !== connection.token_param)
  // Sửa mà chưa đổi khóa hay địa chỉ: thử bằng khóa đã lưu trên máy chủ.
  const usesSavedKey = !!connection && !apiKey && !isEndpointChanged

  const draft: ConnectionDraft = {
    provider,
    ...(isCustom && { base_url: baseUrl, api_style: apiStyle, token_param: tokenParam }),
    ...(apiKey && { api_key: apiKey }),
  }
  const isReadyToCall = !!provider && (usesSavedKey || (isCustom ? !!baseUrl : !!apiKey))

  const models = useMutation({
    mutationFn: () =>
      usesSavedKey ? aiConfigService.listModels(connection!.id) : aiConfigService.listDraftModels(draft),
    onSuccess: (list) => {
      if (list.length) toast.success(`Đã tải ${list.length} mô hình.`)
      else toast.info('Nhà cung cấp không trả về mô hình nào. Hãy nhập tên.')
    },
    onError: showValidationDetail,
  })
  const test = useMutation({
    mutationFn: () =>
      usesSavedKey
        ? aiConfigService.testConnection(connection!.id, model)
        : aiConfigService.testDraft({ ...draft, model }),
    onMutate: () => setResult(null),
    onSuccess: (data) => {
      setResult(data)
      if (usesSavedKey) queryClient.invalidateQueries({ queryKey: ['ai-config'] })
    },
    onError: showValidationDetail,
  })
  const save = useMutation({
    mutationFn: () => {
      const payload: ConnectionPayload = { name, ...draft }
      if (!connection) return aiConfigService.createConnection(payload)
      if (!isEndpointChanged) {
        delete payload.base_url
        delete payload.api_style
        delete payload.token_param
      }
      delete payload.provider
      return aiConfigService.updateConnection(connection.id, payload)
    },
    onSuccess: (saved) => {
      toast.success(`Đã lưu kết nối “${saved.name}”.`)
      queryClient.removeQueries({ queryKey: ['ai-connection-models', saved.id] })
      for (const key of ['ai-config', 'ai-settings', 'ai-prices']) {
        queryClient.invalidateQueries({ queryKey: [key] })
      }
      onClose()
    },
    onError: showValidationDetail,
  })

  const chooseProvider = (code: string) => {
    setProvider(code)
    const previous = presets.find((item) => item.code === provider)?.label
    if (!name || name === previous) setName(presets.find((item) => item.code === code)?.label ?? '')
    setModel('')
    setResult(null)
    models.reset()
  }

  return (
    <form
      autoComplete="off"
      className="flex min-h-full flex-col"
      onSubmit={(event) => {
        event.preventDefault()
        save.mutate()
      }}
    >
      <SheetHeader>
        <SheetTitle>{connection ? 'Sửa kết nối' : 'Thêm kết nối'}</SheetTitle>
        <SheetDescription>
          {connection
            ? `${preset?.label ?? 'Tự cấu hình'}. Muốn đổi nhà cung cấp, hãy thêm kết nối mới.`
            : 'Mỗi kết nối dùng một khóa API. Một nhà cung cấp có thể có nhiều kết nối.'}
        </SheetDescription>
      </SheetHeader>

      <div className="flex-1 space-y-5 py-5">
        {!connection && (
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-medium">Nhà cung cấp</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {[...presets.map(({ code, label }) => ({ code, label })), { code: CUSTOM, label: 'Tự cấu hình' }].map(
                ({ code, label }) => (
                  <button
                    key={code}
                    type="button"
                    aria-pressed={provider === code}
                    onClick={() => chooseProvider(code)}
                    className={cn(
                      'flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-md border px-2 py-2 text-center text-sm hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
                      code === CUSTOM && 'border-dashed',
                      provider === code && 'border-primary bg-primary/5 font-medium text-primary'
                    )}
                  >
                    {code === CUSTOM && <Plus className="h-4 w-4 shrink-0" />}
                    {label}
                  </button>
                )
              )}
            </div>
          </fieldset>
        )}

        {provider && (
          <>
            <div className="space-y-2">
              <Label htmlFor="ai-connection-name">Tên kết nối</Label>
              <Input
                id="ai-connection-name"
                required
                maxLength={100}
                placeholder="Ví dụ: OpenAI cho chatbot"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ai-connection-url">Địa chỉ API</Label>
              <Input
                id="ai-connection-url"
                type="url"
                required
                readOnly={!isCustom}
                maxLength={500}
                className={cn(!isCustom && 'bg-muted text-muted-foreground')}
                placeholder="https://api.example.com/v1"
                value={isCustom ? baseUrl : (preset?.base_url ?? '')}
                onChange={(event) => setBaseUrl(event.target.value)}
              />
              {isCustom && (
                <p className="text-xs text-muted-foreground">
                  Chỉ nhận địa chỉ https công khai. Mô hình trong mạng nội bộ phải đi qua cổng mặc định.
                </p>
              )}
            </div>
            {isCustom && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="ai-connection-style">Kiểu API</Label>
                  <Select value={apiStyle} onValueChange={(value) => setApiStyle(value as ApiStyle)}>
                    <SelectTrigger id="ai-connection-style" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="openai">OpenAI Chat Completions</SelectItem>
                      <SelectItem value="anthropic">Anthropic Messages</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {apiStyle === 'openai' && (
                  <div className="space-y-2">
                    <Label htmlFor="ai-connection-token">Tham số giới hạn token</Label>
                    <Select value={tokenParam} onValueChange={(value) => setTokenParam(value as TokenParam)}>
                      <SelectTrigger id="ai-connection-token" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="max_tokens">max_tokens</SelectItem>
                        <SelectItem value="max_completion_tokens">max_completion_tokens</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="ai-connection-key">Khóa API{isCustom && ' (không bắt buộc)'}</Label>
              <Input
                id="ai-connection-key"
                type="password"
                autoComplete="new-password"
                maxLength={500}
                required={!isCustom && (!connection || connection.needs_new_key)}
                disabled={!canStoreKeys}
                value={apiKey}
                onChange={(event) => {
                  setApiKey(event.target.value)
                  setResult(null)
                }}
              />
              <p className="text-xs text-muted-foreground">
                {!canStoreKeys
                  ? 'Máy chủ chưa có AI_CREDENTIALS_KEY nên chưa lưu được khóa.'
                  : connection?.has_key && !connection.needs_new_key
                    ? isEndpointChanged && baseUrl !== connection.base_url
                      ? 'Đã đổi địa chỉ nên cần nhập lại khóa.'
                      : `Để trống nếu giữ khóa hiện tại (••••${connection.api_key_last4 ?? ''}).`
                    : 'Khóa được mã hóa khi lưu và không hiện lại.'}
                {preset && (
                  <>
                    {' '}
                    <a
                      href={preset.key_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline"
                    >
                      Trang của nhà cung cấp <ExternalLink className="h-3 w-3" />
                    </a>
                  </>
                )}
              </p>
              {provider === 'anthropic' && (
                <p className="text-xs text-muted-foreground">
                  Dùng khóa gắn với một workspace. Khóa cấp cho cả tổ chức chưa được hỗ trợ.
                </p>
              )}
            </div>
            <div className="space-y-2 rounded-md border p-3">
              <Label htmlFor="ai-connection-model">Gọi thử với mô hình</Label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="min-w-0 flex-1">
                  <ModelCombobox
                    id="ai-connection-model"
                    value={model}
                    onChange={(value) => {
                      setModel(value)
                      setResult(null)
                    }}
                    models={models.data ?? []}
                    isLoading={models.isPending}
                  />
                </div>
                {preset?.lists_models !== false && (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!isReadyToCall || models.isPending}
                    onClick={() => models.mutate()}
                  >
                    {models.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                    Tải danh sách
                  </Button>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={!isReadyToCall || !model || test.isPending}
                  onClick={() => test.mutate()}
                >
                  {test.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                  Kiểm tra kết nối
                </Button>
                <span className="text-xs text-muted-foreground">Tốn một lượng token nhỏ.</span>
              </div>
              {result && <TestResult result={result} />}
            </div>
          </>
        )}
      </div>

      <SheetFooter className="flex-row justify-end">
        <Button type="button" variant="outline" onClick={onClose}>
          Hủy
        </Button>
        <Button type="submit" disabled={!provider || save.isPending}>
          {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          Lưu
        </Button>
      </SheetFooter>
    </form>
  )
}
