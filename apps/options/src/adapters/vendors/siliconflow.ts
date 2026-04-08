import type { AiVendorAdapter } from '../types';

export const siliconflowVendor: AiVendorAdapter = {
  id: 'siliconflow',
  label: 'SiliconFlow',
  description: 'OpenAI 兼容接口，可接入多家开源模型。',
  apiStyle: 'openai-compatible',
  defaultBaseUrl: 'https://api.siliconflow.cn/v1',
  defaultModelId: 'Qwen/Qwen2.5-72B-Instruct',
  allowCustomModel: true,
  allowCustomBaseUrl: true,
  models: [
    { id: 'Qwen/Qwen2.5-72B-Instruct', label: 'Qwen/Qwen2.5-72B-Instruct', tags: ['text'] },
    { id: 'Qwen/Qwen2.5-32B-Instruct', label: 'Qwen/Qwen2.5-32B-Instruct', tags: ['text'] },
    { id: 'meta-llama/Meta-Llama-3.1-70B-Instruct', label: 'meta-llama/Meta-Llama-3.1-70B-Instruct', tags: ['text'] }
  ]
};
