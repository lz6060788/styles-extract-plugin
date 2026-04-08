export type ProviderId =
  | 'openai'
  | 'google'
  | 'openrouter'
  | 'groq'
  | 'deepseek'
  | 'siliconflow'
  | 'together'
  | 'dashscope'
  | 'xai'
  | 'minimax'
  | 'openai-compatible'
  | 'heuristic';

export type Settings = {
  model: {
    provider: ProviderId;
    model: string;
    apiKey: string;
    baseUrl: string;
  };
  privacy: {
    includeScreenshotByDefault: boolean;
    includeDomSnapshotByDefault: boolean;
    savePromptLog: boolean;
  };
  output: {
    includeReferenceCrops: boolean;
  };
};

export const defaultSettings: Settings = {
  model: {
    provider: 'openai',
    model: 'gpt-5.4-mini',
    apiKey: '',
    baseUrl: 'https://api.openai.com/v1'
  },
  privacy: {
    includeScreenshotByDefault: true,
    includeDomSnapshotByDefault: true,
    savePromptLog: false
  },
  output: {
    includeReferenceCrops: false
  }
};

export function mergeSettings(base: Settings, incoming?: Partial<Settings>): Settings {
  return {
    ...base,
    ...incoming,
    model: {
      ...base.model,
      ...(incoming?.model || {})
    },
    privacy: {
      ...base.privacy,
      ...(incoming?.privacy || {})
    },
    output: {
      ...base.output,
      ...(incoming?.output || {})
    }
  };
}
