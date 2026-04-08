import type { AiVendorAdapter } from '../types';

export const openaiVendor: AiVendorAdapter = {
  id: 'openai',
  label: 'OpenAI',
  description: '官方接口。优先推荐使用可用的 GPT-5.4 系列；旧模型保留兼容。',
  apiStyle: 'openai-compatible',
  defaultBaseUrl: 'https://api.openai.com/v1',
  defaultModelId: 'gpt-5.4-mini',
  allowCustomModel: true,
  allowCustomBaseUrl: true,
  models: [
    { id: 'gpt-5.4', label: 'gpt-5.4', tags: ['vision'] },
    { id: 'gpt-5.4-mini', label: 'gpt-5.4-mini', tags: ['vision'] },
    { id: 'gpt-5.4-nano', label: 'gpt-5.4-nano', tags: ['text'] },
    { id: 'gpt-4.1-mini', label: 'gpt-4.1-mini', tags: ['vision'] },
    { id: 'gpt-4.1', label: 'gpt-4.1', tags: ['vision'] },
    { id: 'gpt-4o-mini', label: 'gpt-4o-mini', tags: ['vision'] },
    { id: 'gpt-4o', label: 'gpt-4o', tags: ['vision'] }
  ]
};
