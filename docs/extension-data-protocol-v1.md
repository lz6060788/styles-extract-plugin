# Extension Data Protocol v1.0

本文定义 Chrome 插件内各模块（Popup / Background / Content Script / Options）之间的数据协议与消息类型，保证并行开发和可扩展。

## 1. 模块职责

- **Popup**：触发分析、展示进度与结果。
- **Background (Service Worker)**：任务编排、截图、模型调用、导出。
- **Content Script**：页面结构与样式特征抽取。
- **Options**：模型厂商与 API Key 配置。

## 2. 传输原则

- 统一使用 `chrome.runtime.sendMessage` / `chrome.tabs.sendMessage`。
- 所有消息必须包含 `type` 与 `requestId`。
- 长任务通过 `TASK_PROGRESS` 事件分阶段反馈。
- API Key 永不下发到 Content Script。

## 3. TypeScript 协议（建议直接落地）

```ts
export type Provider = 'openai' | 'anthropic' | 'gemini' | 'custom';

export interface ModelConfig {
  provider: Provider;
  model: string;
  apiKeyRef: string;      // 仅引用，不传明文
  baseUrl?: string;
  temperature?: number;
}

export interface StartAnalysisRequest {
  type: 'START_ANALYSIS';
  requestId: string;
  tabId: number;
  options: {
    includeScreenshot: boolean;
    includeDomSnapshot: boolean;
    includeCrops?: boolean;
    outputFormat: 'style-pack';
  };
}

export interface TaskProgressEvent {
  type: 'TASK_PROGRESS';
  requestId: string;
  stage:
    | 'INIT'
    | 'CAPTURE_SCREENSHOT'
    | 'EXTRACT_DOM'
    | 'BUILD_PROMPT'
    | 'CALL_LLM'
    | 'GENERATE_FILES'
    | 'EXPORT_PACK'
    | 'DONE';
  progress: number; // 0-100
  message?: string;
}

export interface StartAnalysisResult {
  type: 'ANALYSIS_RESULT';
  requestId: string;
  success: boolean;
  data?: {
    packId: string;
    files: {
      report: string;
      tokens: string;
      snippets: string;
      referenceFull?: string;
    };
    preview: {
      styleIdentity: string[];
      summary: string;
    };
  };
  error?: {
    code:
      | 'NO_MODEL_CONFIG'
      | 'CAPTURE_FAILED'
      | 'DOM_EXTRACTION_FAILED'
      | 'LLM_FAILED'
      | 'EXPORT_FAILED';
    message: string;
    retryable: boolean;
  };
}

export interface ExtractDomRequest {
  type: 'EXTRACT_DOM_SNAPSHOT';
  requestId: string;
  profile: 'v1-lite';
}

export interface DomSnapshot {
  meta: {
    url: string;
    title: string;
    viewport: { width: number; height: number };
  };
  colors: {
    palette: Array<{ hex: string; weight: number; role?: string }>;
  };
  typography: {
    families: Array<{ name: string; ratio: number }>;
    sizes: Array<{ px: number; count: number }>;
    weights: Array<{ weight: number; count: number }>;
  };
  layout: {
    containerMaxWidth?: number;
    gridUsageRatio: number;
    flexUsageRatio: number;
    sections: Array<'header' | 'hero' | 'main' | 'sidebar' | 'footer'>;
    symmetry: 'symmetric' | 'asymmetric' | 'mixed';
  };
  components: {
    buttonCount: number;
    cardCount: number;
    formCount: number;
    navCount: number;
  };
  motion: {
    transitionCount: number;
    animationCount: number;
    commonDurationsMs: number[];
  };
  scene3d: {
    level: 'none' | 'mild' | 'strong';
    evidence: string[];
  };
}
```

## 4. 配置存储协议

```ts
export interface SettingsStore {
  model: ModelConfig;
  privacy: {
    includeScreenshotByDefault: boolean;
    includeDomSnapshotByDefault: boolean;
    redactPii: boolean;
    savePromptLog: boolean;
  };
  output: {
    exportZip: boolean;
    includeReferenceCrops: boolean;
  };
}
```

存储建议：
- `chrome.storage.local` 存配置。
- `apiKeyRef` 指向本地受控条目，不在消息中传递明文 key。

## 5. 任务时序

1. Popup 发送 `START_ANALYSIS`
2. Background 校验配置（失败直接返回 `ANALYSIS_RESULT.error`）
3. Background 截图并发送进度
4. Background 触发 Content Script 执行 `EXTRACT_DOM_SNAPSHOT`
5. Background 组装 Prompt，调用 Provider Adapter
6. Background 生成 `style-report.md`/`theme-tokens.json`/`style-snippets.md`/`manifest.json`
7. Background 打包导出并返回 `ANALYSIS_RESULT`

## 6. Provider Adapter 输出契约

要求 LLM 返回结构化 JSON（非自由文本）：

```ts
export interface LlmStructuredOutput {
  reportMarkdown: string;
  themeTokensJson: Record<string, unknown>;
  snippetsMarkdown: string;
  quality: {
    confidence: number; // 0-1
    warnings: string[];
  };
}
```

## 7. 错误码约定

- `NO_MODEL_CONFIG`：未配置模型厂商/模型/API key
- `CAPTURE_FAILED`：截图失败（标签页权限或页面限制）
- `DOM_EXTRACTION_FAILED`：脚本注入或抽取失败
- `LLM_FAILED`：供应商接口错误、超时、限流
- `EXPORT_FAILED`：文件写入或压缩失败

每个错误需返回：
- 可读错误信息
- `retryable` 布尔值
- 可选 `actionHint`（如“请前往设置页配置 API Key”）

## 8. 向 Edge 兼容的保留策略

- 避免使用 Chrome 独占 API（除命名空间差异外）。
- 消息协议与数据结构保持浏览器无关。
- Provider Adapter 与导出逻辑与浏览器平台解耦。

## 9. V1 最小实现范围

- 支持单个 provider（建议 OpenAI）+ 可扩展接口
- 只处理当前激活标签页首屏
- 输出 style-pack（4 个核心文件 + manifest）
- Popup 显示进度与结果入口
