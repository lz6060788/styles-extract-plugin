import type { AiVendorAdapter } from '../types';

export const groqVendor: AiVendorAdapter = {
  id: 'groq',
  label: 'Groq',
  description: 'OpenAI 兼容接口，主打推理吞吐与低延迟。',
  apiStyle: 'openai-compatible',
  defaultBaseUrl: 'https://api.groq.com/openai/v1',
  defaultModelId: 'llama-3.1-70b-versatile',
  allowCustomModel: true,
  allowCustomBaseUrl: false,
  models: [
    { id: 'llama-3.1-70b-versatile', label: 'llama-3.1-70b-versatile', tags: ['text'] },
    { id: 'llama-3.1-8b-instant', label: 'llama-3.1-8b-instant', tags: ['text'] },
    { id: 'mixtral-8x7b-32768', label: 'mixtral-8x7b-32768', tags: ['text'] }
  ]
};
