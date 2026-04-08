import type { AiVendorAdapter } from '../types';

export const togetherVendor: AiVendorAdapter = {
  id: 'together',
  label: 'Together',
  description: 'OpenAI 兼容接口，适合开源模型推理。',
  apiStyle: 'openai-compatible',
  defaultBaseUrl: 'https://api.together.xyz/v1',
  defaultModelId: 'meta-llama/Meta-Llama-3.1-70B-Instruct-Turbo',
  allowCustomModel: true,
  allowCustomBaseUrl: false,
  models: [
    { id: 'meta-llama/Meta-Llama-3.1-70B-Instruct-Turbo', label: 'Llama 3.1 70B Turbo', tags: ['text'] },
    { id: 'Qwen/Qwen2.5-72B-Instruct-Turbo', label: 'Qwen2.5 72B Turbo', tags: ['text'] }
  ]
};
