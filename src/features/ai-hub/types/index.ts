export interface AIModel {
  id: string;
}

export type SpendPeriod = 'day' | 'month' | 'year' | 'all';

export interface AIConnectionOption {
  /** null là cổng mặc định trong .env */
  id: string | null;
  name: string;
  models: string[];
}

export interface AISettings {
  active_model: string;
  active_embedding_model: string;
  chat_models: AIModel[];
  embedding_models: AIModel[];
  embedding_priority_list?: string[];
  connections: AIConnectionOption[];
  log_models: string[];
}

export interface AIPlaygroundRequest {
  connection_id: string | null;
  model: string;
  prompt: string;
  system_prompt?: string;
  /** null: không gửi tham số này */
  temperature?: number | null;
  max_tokens?: number;
}

export interface AIPlaygroundResponse {
  response: string;
  latency_ms: number;
  actual_model: string;
}

export interface AIEmbeddingPlaygroundRequest {
  model: string;
  input: string;
}

export interface AIEmbeddingPlaygroundResponse {
  embedding: number[];
  dimensions: number;
  latency_ms: number;
  actual_model: string;
}

export interface AILogItem {
  id: string;
  user_id: string | null;
  username: string | null;
  task: string | null;
  connection_name: string | null;
  requested_model: string | null;
  model: string;
  prompt: string;
  response: string | null;
  tokens_prompt: number;
  tokens_completion: number;
  cost: number;
  cost_source: string | null;
  latency_ms: number;
  status: string;
  error_message: string | null;
  created_at: string;
}

export interface AILogListResponse {
  total: number;
  page: number;
  page_size: number;
  items: AILogItem[];
}

export interface AIUsage {
  total_cost: number;
  total_tokens: number;
  total_requests: number;
}

export interface AISpendItem extends AIUsage {
  label: string;
}

export interface AIUserSpendItem extends AIUsage {
  user_id: string | null;
  username: string;
  full_name: string | null;
}

export interface AISpendResponse {
  totals: AIUsage & {
    failed_requests: number;
    unpriced_requests: number;
    legacy_requests: number;
  };
  time_series: AISpendItem[];
  user_spend: AIUserSpendItem[];
  task_spend: (AIUsage & { task: string })[];
  model_spend: (AIUsage & { model: string })[];
}

export type ConfigurableTask = 'chatbot' | 'translation';
export type ApiStyle = 'openai' | 'anthropic';
export type TokenParam = 'max_tokens' | 'max_completion_tokens';

export interface ProviderPreset {
  code: string;
  label: string;
  base_url: string;
  key_url: string;
  api_style: ApiStyle;
  token_param: TokenParam;
  lists_models: boolean;
}

export interface AIConnection {
  id: string;
  name: string;
  provider: string;
  api_style: ApiStyle;
  base_url: string;
  token_param: TokenParam;
  has_key: boolean;
  api_key_last4: string | null;
  needs_new_key: boolean;
  is_enabled: boolean;
  last_test_at: string | null;
  last_test_ok: boolean | null;
  last_test_message: string | null;
  used_by: ConfigurableTask[];
}

export interface TaskSetting {
  task: ConfigurableTask;
  label: string;
  configured: boolean;
  connection_id: string | null;
  model: string;
  temperature: number | null;
  max_output_tokens: number | null;
  env_model: string;
  last_call_at: string | null;
  last_call_ok: boolean | null;
  last_call_message: string | null;
}

export interface AIConfig {
  can_store_keys: boolean;
  env_has_key: boolean;
  presets: ProviderPreset[];
  connections: AIConnection[];
  tasks: TaskSetting[];
}

export interface TaskSettingPayload {
  connection_id: string | null;
  model: string;
  temperature: number | null;
  max_output_tokens: number | null;
}

export interface ConnectionDraft {
  provider: string;
  base_url?: string;
  api_style?: ApiStyle;
  token_param?: TokenParam;
  api_key?: string;
}

export interface ConnectionPayload extends Partial<ConnectionDraft> {
  name?: string;
  is_enabled?: boolean;
}

export interface ConnectionTestResult {
  ok: boolean;
  message: string;
  latency_ms: number;
}

export interface ModelPrice {
  price_scope: string;
  scope_label: string;
  model: string;
  has_price: boolean;
  input_per_1m: number | null;
  output_per_1m: number | null;
  unpriced_calls: number;
}
