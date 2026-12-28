import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { BarChart3, BrainCircuit, ListTodo, MessageSquare, Settings2 } from 'lucide-react'

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/components/ui/tabs'
import { isSuperAdmin, useAuthStore } from '@/stores/authStore'
import { aiHubService } from '../services/aiHubService'
import { AIConfigPanel } from '../components/AIConfigPanel'
import { AIPlayground } from '../components/AIPlayground'
import { AISpendAnalytics } from '../components/AISpendAnalytics'
import { AILogList } from '../components/AILogList'

const TABS = [
  { value: 'config', label: 'Cấu hình', icon: Settings2, superAdminOnly: true },
  { value: 'playground', label: 'Playground', icon: MessageSquare },
  { value: 'spend', label: 'Thống kê chi phí', icon: BarChart3 },
  { value: 'logs', label: 'Nhật ký cuộc gọi', icon: ListTodo },
]

export function AIHubPage() {
  const canConfigure = isSuperAdmin(useAuthStore((state) => state.user))
  const tabs = TABS.filter((tab) => canConfigure || !tab.superAdminOnly)
  const [activeTab, setActiveTab] = useState(tabs[0].value)

  const { data: aiSettings, isLoading } = useQuery({
    queryKey: ['ai-settings'],
    queryFn: aiHubService.getAISettings,
    refetchOnMount: 'always',
  })

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="space-y-1 border-b pb-4">
        <h2 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <BrainCircuit className="h-6 w-6 text-primary shrink-0" />
          AI Management Hub
        </h2>
        <p className="text-muted-foreground text-sm leading-normal">
          {canConfigure
            ? 'Chọn AI cho chatbot và dịch bài, gọi thử, xem chi phí và nhật ký cuộc gọi.'
            : 'Gọi thử mô hình AI, xem chi phí và nhật ký cuộc gọi.'}
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full gap-6">
        <div className="overflow-x-auto overflow-y-hidden">
          <TabsList>
            {tabs.map(({ value, label, icon: Icon }) => (
              <TabsTrigger key={value} value={value} className="cursor-pointer px-3">
                <Icon className="max-sm:hidden" />
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        {canConfigure && (
          <TabsContent value="config">
            <AIConfigPanel gatewayModels={aiSettings?.chat_models.map((model) => model.id) ?? []} />
          </TabsContent>
        )}
        <TabsContent value="playground">
          <AIPlayground
            connections={aiSettings?.connections ?? []}
            defaultModel={aiSettings?.active_model ?? ''}
            isLoadingModels={isLoading}
          />
        </TabsContent>
        <TabsContent value="spend">
          <AISpendAnalytics modelType="chat" />
        </TabsContent>
        <TabsContent value="logs">
          <AILogList modelType="chat" logModels={aiSettings?.log_models ?? []} />
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default AIHubPage
