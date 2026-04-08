import type { AiVendorAdapter } from '../types';

export const openrouterVendor: AiVendorAdapter = {
  id: 'openrouter',
  label: 'OpenRouter',
  description: 'OpenAI 兼容入口，模型名通常包含厂商前缀。',
  apiStyle: 'openai-compatible',
  defaultBaseUrl: 'https://openrouter.ai/api/v1',
  defaultModelId: 'openai/gpt-4o-mini',
  allowCustomModel: true,
  allowCustomBaseUrl: false,
  models: [
    { id: 'openai/gpt-4o-mini', label: 'openai/gpt-4o-mini', tags: ['vision'] },
    { id: 'openai/gpt-4o', label: 'openai/gpt-4o', tags: ['vision'] },
    { id: 'anthropic/claude-3.5-sonnet', label: 'anthropic/claude-3.5-sonnet', tags: ['vision'] },
    { id: 'google/gemini-2.0-flash', label: 'google/gemini-2.0-flash', tags: ['vision'] },
    { id: 'meta-llama/llama-3.1-70b-instruct', label: 'meta-llama/llama-3.1-70b-instruct', tags: ['text'] }
  ]
};
