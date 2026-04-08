import type { AiVendorAdapter } from '../types';

export const heuristicVendor: AiVendorAdapter = {
  id: 'heuristic',
  label: '本地启发式',
  description: '不调用远端模型，仅导出规则化报告（无图像理解）。',
  apiStyle: 'local',
  defaultBaseUrl: '',
  models: [{ id: 'heuristic', label: 'heuristic', tags: ['text'] }],
  defaultModelId: 'heuristic',
  allowCustomModel: false,
  allowCustomBaseUrl: false
};
