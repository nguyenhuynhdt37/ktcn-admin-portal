import { useQuery } from '@tanstack/react-query'
import { Fingerprint } from 'lucide-react'

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/components/ui/tabs'
import { aiHubService } from '../services/aiHubService'
import { AIEmbeddingSandbox } from '../components/AIEmbeddingSandbox'
import { AISpendAnalytics } from '../components/AISpendAnalytics'
import { AILogList } from '../components/AILogList'

export function EmbeddingSettingsPage() {
  const { data: aiSettings } = useQuery({
    queryKey: ['ai-settings'],
    queryFn: aiHubService.getAISettings,
    refetchOnMount: 'always',
  })
  const activeModel = aiSettings?.active_embedding_model ?? ''

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="space-y-1 border-b pb-4">
        <h2 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <Fingerprint className="h-6 w-6 text-primary shrink-0" />
          Vector hóa (Embedding)
        </h2>
        <p className="text-muted-foreground text-sm leading-normal">
          Thử tạo vector qua cổng mặc định, xem chi phí và nhật ký. Mô hình đang dùng:{' '}
          <span className="font-mono text-foreground">{activeModel || '…'}</span>, đặt bằng AI_EMBEDDING_MODEL trong
          .env.
        </p>
      </div>

      <Tabs defaultValue="sandbox" className="w-full gap-6">
        <div className="overflow-x-auto overflow-y-hidden">
          <TabsList>
            <TabsTrigger value="sandbox" className="cursor-pointer px-3">Sandbox</TabsTrigger>
            <TabsTrigger value="spend" className="cursor-pointer px-3">Thống kê chi phí</TabsTrigger>
            <TabsTrigger value="logs" className="cursor-pointer px-3">Nhật ký cuộc gọi</TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="sandbox">
          <AIEmbeddingSandbox
            embeddingModels={aiSettings?.embedding_models ?? []}
            defaultModel={activeModel}
          />
        </TabsContent>
        <TabsContent value="spend">
          <AISpendAnalytics modelType="embedding" />
        </TabsContent>
        <TabsContent value="logs">
          <AILogList modelType="embedding" logModels={aiSettings?.log_models ?? []} />
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default EmbeddingSettingsPage
