import type { AiVendorAdapter } from '../types';

export const dashscopeVendor: AiVendorAdapter = {
  id: 'dashscope',
  label: 'DashScope',
  description: '阿里云 OpenAI 兼容模式入口（compatible-mode）。',
  apiStyle: 'openai-compatible',
  defaultBaseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
  defaultModelId: 'qwen3.6-plus',
  allowCustomModel: true,
  allowCustomBaseUrl: true,
  models: [
    { id: 'qwen3.6-plus', label: 'qwen3.6-plus', tags: ['vision'] },
    { id: 'qwen-plus', label: 'qwen-plus', tags: ['text'] },
    { id: 'qwen-turbo', label: 'qwen-turbo', tags: ['text'] },
    { id: 'qwen-vl-plus', label: 'qwen-vl-plus', tags: ['vision'] }
  ]
};
