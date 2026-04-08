import type { AiVendorAdapter } from '../types';

export const deepseekVendor: AiVendorAdapter = {
  id: 'deepseek',
  label: 'DeepSeek',
  description: 'OpenAI 兼容接口，适合通用文本与代码生成场景。',
  apiStyle: 'openai-compatible',
  defaultBaseUrl: 'https://api.deepseek.com/v1',
  defaultModelId: 'deepseek-chat',
  allowCustomModel: true,
  allowCustomBaseUrl: true,
  models: [
    { id: 'deepseek-chat', label: 'deepseek-chat', tags: ['text'] },
    { id: 'deepseek-reasoner', label: 'deepseek-reasoner', tags: ['text'] }
  ]
};
