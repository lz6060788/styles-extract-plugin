import type { AiVendorAdapter } from '../types';

export const openaiCompatibleVendor: AiVendorAdapter = {
  id: 'openai-compatible',
  label: '自定义兼容接口',
  description: '适配任意 OpenAI 兼容网关。需要手动填写 baseUrl 与 model。',
  apiStyle: 'openai-compatible',
  defaultBaseUrl: '',
  defaultModelId: '',
  allowCustomModel: true,
  allowCustomBaseUrl: true,
  models: []
};
