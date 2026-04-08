import type { AiVendorAdapter } from '../types';

export const minimaxVendor: AiVendorAdapter = {
  id: 'minimax',
  label: 'MiniMax',
  description: 'MiniMax 的 OpenAI 兼容入口。支持 MiniMax-M2 与 MiniMax-M2.7 系列模型。',
  apiStyle: 'openai-compatible',
  defaultBaseUrl: 'https://api.minimax.io/v1',
  defaultModelId: 'MiniMax-M2.7',
  allowCustomModel: true,
  allowCustomBaseUrl: true,
  models: [
    { id: 'MiniMax-M2', label: 'MiniMax-M2', tags: ['vision'] },
    { id: 'MiniMax-M2-Stable', label: 'MiniMax-M2-Stable', tags: ['vision'] },
    { id: 'MiniMax-M2.7', label: 'MiniMax-M2.7', tags: ['text'] },
    { id: 'MiniMax-M2.7-highspeed', label: 'MiniMax-M2.7-highspeed', tags: ['text'] }
  ]
};
