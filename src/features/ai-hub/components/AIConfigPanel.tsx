import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, Loader2 } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import { aiConfigService } from '../services/aiConfigService'
import { apiErrorMessage } from '../utils/errors'
import { ConnectionList } from './ConnectionList'
import { ModelPriceTable } from './ModelPriceTable'
import { TaskSettingCard } from './TaskSettingCard'

export function AIConfigPanel({ gatewayModels }: { gatewayModels: string[] }) {
  const { data: config, error, isLoading, refetch } = useQuery({
    queryKey: ['ai-config'],
    queryFn: aiConfigService.getConfig,
  })

  if (isLoading) return <Loader2 className="mx-auto my-12 h-6 w-6 animate-spin text-primary" />
  if (!config) {
    return (
      <div className="space-y-3 py-8 text-center text-sm">
        <p className="text-destructive">{apiErrorMessage(error, 'Không tải được cấu hình AI.')}</p>
        <Button variant="outline" onClick={() => refetch()}>
          Thử lại
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {!config.can_store_keys && (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Chưa lưu được khóa API</AlertTitle>
          <AlertDescription>
            Máy chủ chưa đặt AI_CREDENTIALS_KEY hoặc giá trị sai định dạng. Chatbot và dịch bài vẫn chạy bằng cấu
            hình .env. Người quản trị máy chủ cần thêm biến này rồi khởi động lại backend.
          </AlertDescription>
        </Alert>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-2">
        {config.tasks.map((setting) => (
          <TaskSettingCard
            // Dựng lại form khi thiết lập đã lưu thay đổi
            key={[setting.task, setting.connection_id, setting.model, setting.temperature, setting.max_output_tokens].join('|')}
            setting={setting}
            connections={config.connections}
            gatewayModels={gatewayModels}
          />
        ))}
      </div>
      <ConnectionList config={config} />
      <ModelPriceTable />
    </div>
  )
}
