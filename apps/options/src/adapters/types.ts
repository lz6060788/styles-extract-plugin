import type { ProviderId } from '../lib/settings';

export type ModelTag = 'vision' | 'text';

export type VendorModel = {
  id: string;
  label: string;
  tags: ModelTag[];
};

export type AiVendorAdapter = {
  id: ProviderId;
  label: string;
  description: string;
  apiStyle: 'openai-compatible' | 'local';
  defaultBaseUrl: string;
  models: VendorModel[];
  defaultModelId?: string;
  allowCustomModel?: boolean;
  allowCustomBaseUrl?: boolean;
};
