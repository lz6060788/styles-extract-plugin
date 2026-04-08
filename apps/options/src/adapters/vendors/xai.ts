import type { AiVendorAdapter } from '../types';

export const xaiVendor: AiVendorAdapter = {
  id: 'xai',
  label: 'xAI',
  description: 'OpenAI 兼容接口（部分区域/账户限制以平台为准）。',
  apiStyle: 'openai-compatible',
  defaultBaseUrl: 'https://api.x.ai/v1',
  defaultModelId: 'grok-2',
  allowCustomModel: true,
  allowCustomBaseUrl: true,
  models: [
    { id: 'grok-2', label: 'grok-2', tags: ['text'] },
    { id: 'grok-2-vision', label: 'grok-2-vision', tags: ['vision'] }
  ]
};
