import type { AiVendorAdapter } from '../types';

export const googleVendor: AiVendorAdapter = {
  id: 'google',
  label: 'Google (Gemini)',
  description: 'Gemini API 的 OpenAI 兼容入口。使用 Gemini API Key 作为 Bearer Token。',
  apiStyle: 'openai-compatible',
  defaultBaseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
  defaultModelId: 'gemini-3-flash-preview',
  allowCustomModel: true,
  allowCustomBaseUrl: true,
  models: [
    { id: 'gemini-3.1-pro-preview', label: 'gemini-3.1-pro-preview', tags: ['vision'] },
    { id: 'gemini-3.1-pro-preview-customtools', label: 'gemini-3.1-pro-preview-customtools', tags: ['vision'] },
    { id: 'gemini-3-flash-preview', label: 'gemini-3-flash-preview', tags: ['vision'] },
    { id: 'gemini-3.1-flash-lite-preview', label: 'gemini-3.1-flash-lite-preview', tags: ['vision'] }
  ]
};
