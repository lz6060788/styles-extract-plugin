import { defaultSettings as DEFAULT_SETTINGS, mergeSettings, type Settings } from '../../shared/src/lib/settings';

const REQUIRED_REPORT_HEADINGS = [
  '# Style Identity',
  '# Visual Language',
  '# Layout Grammar',
  '# 3D / Scene Guidance',
  '# Interaction Signature',
  '# Rebuild Constraints',
  '# VIBE_CODING_BRIEF',
  '# References'
];

chrome.runtime.onInstalled.addListener(async () => {
  const { settings } = await chrome.storage.local.get('settings');
  if (!settings) {
    await chrome.storage.local.set({ settings: DEFAULT_SETTINGS });
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'START_ANALYSIS') {
    runAnalysis(message)
      .then((result) => sendResponse({ ok: true, result }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message?.type === 'CAPTURE_VISIBLE_REQUEST') {
    const sender = _sender as chrome.runtime.MessageSender;
    const op = (async () => {
      try {
        let windowId: number | undefined = undefined;
        const tabId = sender?.tab?.id;
        if (typeof sender?.tab?.windowId === 'number') {
          windowId = sender.tab.windowId;
        } else if (typeof tabId === 'number') {
          try {
            const tabInfo = await chrome.tabs.get(tabId);
            windowId = tabInfo?.windowId;
          } catch {
            windowId = undefined;
          }
        }
        const dataUrl = await chrome.tabs.captureVisibleTab(windowId, { format: 'png' });
        return { ok: true as const, dataUrl };
      } catch (err) {
        try {
          const dataUrl = await chrome.tabs.captureVisibleTab(undefined, { format: 'png' });
          return { ok: true as const, dataUrl };
        } catch (error) {
          return { ok: false as const, error: String((error as { message?: string })?.message || error) };
        }
      }
    })();
    op.then((res) => sendResponse(res)).catch((error) => sendResponse({ ok: false, error: String(error?.message || error) }));
    return true;
  }

  if (message?.type === 'DOWNLOAD_STYLE_PACK') {
    downloadStylePack(message.payload)
      .then(() => sendResponse({ ok: true }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  return false;
});

async function runAnalysis(message: { requestId?: string }) {
  const requestId = message.requestId || crypto.randomUUID();
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (!tab?.id) {
    throw new Error('No active tab found.');
  }

  const settings = await getMergedSettings();
  const includeScreenshot = settings.privacy.includeScreenshotByDefault;
  const includeDomSnapshot = settings.privacy.includeDomSnapshotByDefault;

  let screenshotDataUrl = '';
  if (includeScreenshot) {
    try {
      await ensureTabReadyForExtraction(tab);
      broadcastProgress(requestId, 'CAPTURE_SCREENSHOT', 15, 'Capturing full-page screenshot...');
      const fullPage = (await chrome.tabs.sendMessage(tab.id, { type: 'CAPTURE_FULL_PAGE', requestId })) as {
        ok?: boolean;
        dataUrl?: string;
        error?: string;
      };
      if (fullPage?.ok && fullPage?.dataUrl) {
        screenshotDataUrl = fullPage.dataUrl;
      } else {
        broadcastProgress(requestId, 'CAPTURE_SCREENSHOT_SKIP', 18, String(fullPage?.error || 'Visible capture failed. Skipped.'));
        screenshotDataUrl = '';
      }
    } catch (e) {
      broadcastProgress(requestId, 'CAPTURE_SCREENSHOT_SKIP', 18, String((e as { message?: string })?.message || e));
      screenshotDataUrl = '';
    }
  }

  let snapshot = createEmptySnapshot(tab);
  if (includeDomSnapshot) {
    broadcastProgress(requestId, 'EXTRACT_DOM', 35, 'Extracting DOM snapshot...');
    await ensureTabReadyForExtraction(tab);
    const domSnapshot = await chrome.tabs.sendMessage(tab.id, {
      type: 'EXTRACT_DOM_SNAPSHOT',
      requestId,
      profile: 'v1-lite'
    });

    if (!domSnapshot?.ok) {
      throw new Error(domSnapshot?.error || 'DOM extraction failed.');
    }
    snapshot = domSnapshot.data;
  }

  broadcastProgress(requestId, 'EXTRACT_TOKENS', 55, 'Extracting theme tokens...');
  const themeTokensJson = buildThemeTokensJsonFromSnapshot(snapshot);

  broadcastProgress(requestId, 'CALL_LLM', 60, 'Generating style report...');
  const structured = await generateStructuredOutput({
    snapshot,
    settings,
    requestId,
    page: {
      title: tab.title || '',
      url: tab.url || ''
    }
  });

  broadcastProgress(requestId, 'GENERATE_FILES', 85, 'Building style pack...');
  const pack = buildStylePack({ ...structured, themeTokensJson }, {
    title: tab.title || '',
    url: tab.url || '',
    screenshotDataUrl,
    settings
  });

  const validation = validateStylePack(pack);
  if (!validation.valid) {
    throw new Error(`Style pack validation failed: ${validation.errors.join('; ')}`);
  }

  broadcastProgress(requestId, 'DONE', 100, 'Completed.');

  return {
    requestId,
    pack,
    quality: {
      validation,
      llm: structured?.__meta
    }
  };
}

async function getMergedSettings() {
  const { settings } = (await chrome.storage.local.get('settings')) as { settings?: Partial<Settings> };
  return mergeSettings(DEFAULT_SETTINGS, settings || {});
}

async function ensureTabReadyForExtraction(tab: chrome.tabs.Tab) {
  if (!tab?.id) {
    throw new Error('No active tab found.');
  }

  if (!isSupportedTabUrl(tab.url)) {
    throw new Error('当前页面不支持分析，请切换到普通网页后重试。');
  }

  try {
    await chrome.tabs.sendMessage(tab.id, { type: 'PING_CONTENT_SCRIPT' });
    return;
  } catch (error) {
    if (!shouldInjectContentScript(error)) {
      throw error;
    }
  }

  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['content-script.js']
    });
  } catch (error) {
    if (isUnsupportedInjectionError(error)) {
      throw new Error('当前页面不允许注入脚本，请切换到普通网页后重试。');
    }
    throw error;
  }

  await chrome.tabs.sendMessage(tab.id, { type: 'PING_CONTENT_SCRIPT' });
}

function isSupportedTabUrl(url?: string) {
  return /^https?:\/\//i.test(String(url || ''));
}

function shouldInjectContentScript(error: unknown) {
  const message = String((error as { message?: string })?.message || '');
  return message.includes('Could not establish connection') || message.includes('Receiving end does not exist');
}

function isUnsupportedInjectionError(error: unknown) {
  const message = String((error as { message?: string })?.message || '');
  return message.includes('Cannot access') || message.includes('Cannot inject') || message.includes('The extensions gallery cannot be scripted');
}

function broadcastProgress(requestId: string, stage: string, progress: number, message: string) {
  chrome.runtime.sendMessage({
    type: 'TASK_PROGRESS',
    requestId,
    stage,
    progress,
    message
  });
}

function createEmptySnapshot(tab: chrome.tabs.Tab) {
  return {
    meta: {
      url: tab.url || '',
      title: tab.title || '',
      viewport: { width: 0, height: 0 }
    },
    colors: { palette: [] as Array<{ hex: string }> },
    typography: { families: [] as Array<{ name: string }>, sizes: [] as number[], weights: [] as number[] },
    layout: {
      containerMaxWidth: undefined as number | undefined,
      gridUsageRatio: 0,
      flexUsageRatio: 0,
      sections: [] as string[],
      symmetry: 'mixed' as 'mixed' | 'asymmetric' | 'symmetric'
    },
    components: {
      buttonCount: 0,
      cardCount: 0,
      formCount: 0,
      navCount: 0
    },
    motion: {
      transitionCount: 0,
      animationCount: 0,
      commonDurationsMs: [] as number[]
    },
    scene3d: {
      level: 'none' as 'none' | 'mild' | 'strong',
      evidence: [] as string[]
    }
  };
}

async function generateStructuredOutput({
  snapshot,
  settings,
  page,
  requestId
}: {
  snapshot: unknown;
  settings: Awaited<ReturnType<typeof getMergedSettings>>;
  page: { title: string; url: string };
  requestId: string;
}) {
  const apiKey = settings?.model?.apiKey;
  const provider = settings?.model?.provider;
  if (provider && provider !== 'heuristic' && apiKey) {
    try {
      const result = await callOpenAI(snapshot, settings, page, requestId);
      return {
        ...result,
        __meta: {
          used: 'remote',
          provider,
          model: settings?.model?.model,
          baseUrl: settings?.model?.baseUrl
        }
      };
    } catch (error) {
      if (requestId) {
        broadcastProgress(requestId, 'CALL_LLM_ERROR', 72, String((error as { message?: string })?.message || error));
      }
      return {
        ...localHeuristicOutput(snapshot, page),
        __meta: {
          used: 'heuristic',
          provider,
          model: settings?.model?.model,
          baseUrl: settings?.model?.baseUrl,
          error: String((error as { message?: string })?.message || error)
        }
      };
    }
  }

  return {
    ...localHeuristicOutput(snapshot, page),
    __meta: {
      used: 'heuristic',
      provider: provider || 'heuristic',
      model: settings?.model?.model,
      baseUrl: settings?.model?.baseUrl,
      error: provider === 'heuristic' ? 'provider=heuristic' : 'missing apiKey'
    }
  };
}

async function callOpenAI(snapshot: unknown, settings: Awaited<ReturnType<typeof getMergedSettings>>, page: { url: string }, requestId: string) {
  const provider = settings?.model?.provider;
  const configuredBaseUrl = String(settings?.model?.baseUrl || '').trim();
  const baseUrl = configuredBaseUrl || (provider === 'openai' ? 'https://api.openai.com/v1' : '');
  if (!baseUrl) {
    throw new Error('Base URL is not configured.');
  }
  const model = settings?.model?.model || 'gpt-5.4-mini';
  const endpoint = `${baseUrl.replace(/\/$/, '')}/chat/completions`;
  const timeoutMs = 300000;

  const REPORT_ONLY_REQUIREMENTS = [
    'Return a Markdown report only. Do not wrap the result in JSON.',
    'Focus on natural language style description (visual identity, layout patterns, interaction/motion, and constraints).',
    'You may use these headings for structure if helpful:',
    REQUIRED_REPORT_HEADINGS.join(', ')
  ].join('\n');

  const baseMessages = [
    {
      role: 'system',
      content: [
        'You are a UI design analyst for vibe-coding reconstruction.',
        REPORT_ONLY_REQUIREMENTS
      ].join(' ')
    },
    {
      role: 'user',
      content: [
        `Page: ${page.url}`,
        'Analyze the snapshot and produce a concise style report for reconstruction.',
        JSON.stringify(snapshot).slice(0, 12000)
      ].join('\n')
    }
  ];

  async function postChatCompletions(payload: unknown) {
    if (requestId) {
      broadcastProgress(requestId, 'CALL_LLM_HTTP', 62, `POST ${endpoint}`);
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${settings.model.apiKey}`
        },
        body: JSON.stringify(payload),
        signal: controller.signal
      });

      const text = await response.text().catch(() => '');
      if (!response.ok) {
        const suffix = text ? `: ${text.slice(0, 500)}` : '';
        throw new Error(`OpenAI request failed: ${response.status}${suffix}`);
      }

      if (requestId) {
        broadcastProgress(requestId, 'CALL_LLM_PARSE', 72, 'Response received, parsing...');
      }

      return { responseText: text };
    } catch (error) {
      if ((error as { name?: string })?.name === 'AbortError') {
        throw new Error('OpenAI-compatible request timed out.');
      }
      throw error;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  function getContentFromResponseText(responseText: string) {
    const data = JSON.parse(String(responseText || '{}')) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return data.choices?.[0]?.message?.content;
  }

  const payload = {
    model,
    temperature: 0.2,
    max_tokens: 1800,
    messages: baseMessages
  };

  const { responseText } = await postChatCompletions(payload);
  const content = getContentFromResponseText(responseText);
  try {
    const raw = String(content || '');
    const trimmed = raw.trim();
    const looksLikeJson = trimmed.startsWith('{') || /^```(?:json)?\s*{/.test(trimmed);
    if (!looksLikeJson) {
      throw new Error('Model returned markdown (not JSON).');
    }
    const parsed = parseModelJson(trimmed);
    return normalizeStructuredOutput(parsed, snapshot, page);
  } catch (parseError) {
    const markdown = String(content || '').trim();
    if (!markdown) {
      throw parseError;
    }
    const fallback = localHeuristicOutput(snapshot, page);
    return {
      reportMarkdown: sanitizeReportMarkdown(markdown, fallback.reportMarkdown),
      themeTokensJson: fallback.themeTokensJson,
      snippetsMarkdown: fallback.snippetsMarkdown
    };
  }
}

function parseModelJson(content: string) {
  if (!content) {
    throw new Error('No model output content.');
  }

  const trimmed = String(content).trim();
  if (trimmed.startsWith('{')) {
    return JSON.parse(trimmed);
  }

  const codeBlockMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (codeBlockMatch?.[1]) {
    return JSON.parse(codeBlockMatch[1]);
  }

  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
  }

  throw new Error('Unable to parse model JSON output.');
}

type SnapshotColor = { hex: string };
type Snapshot = {
  tokens?: {
    cssVars?: Record<string, string>;
    computed?: {
      fontFamily?: string;
      fontSize?: string;
      fontWeight?: string;
      color?: string;
      backgroundColor?: string;
    };
    spacingCandidates?: Array<number>;
  };
  colors?: { palette?: SnapshotColor[] };
  typography?: { families?: Array<{ name: string }> };
  layout?: {
    symmetry?: string;
    sections?: string[];
    gridUsageRatio?: number;
    flexUsageRatio?: number;
  };
  motion?: { transitionCount?: number; animationCount?: number };
  scene3d?: { level?: string };
};

type StructuredOutput = {
  reportMarkdown: string;
  themeTokensJson: unknown;
  snippetsMarkdown: string;
};

function normalizeStructuredOutput(parsed: Partial<StructuredOutput> | undefined, snapshot: unknown, page: { url: string }) {
  const fallback = localHeuristicOutput(snapshot, page);

  const reportMarkdown = sanitizeReportMarkdown(parsed?.reportMarkdown, fallback.reportMarkdown);
  const themeTokensJson = sanitizeThemeTokensJson(parsed?.themeTokensJson, fallback.themeTokensJson);
  const snippetsMarkdown = sanitizeSnippetsMarkdown(parsed?.snippetsMarkdown, fallback.snippetsMarkdown);

  return {
    reportMarkdown,
    themeTokensJson,
    snippetsMarkdown
  };
}

function sanitizeReportMarkdown(value: unknown, fallback: string) {
  const markdown = String(value || '').trim();
  if (!markdown) {
    return fallback;
  }
  return markdown;
}

function sanitizeSnippetsMarkdown(value: unknown, fallback: string) {
  const markdown = String(value || '').trim();
  if (!markdown) {
    return fallback;
  }
  const required = [
    '## CSS Variables (:root)',
    '## Base Typography & Page',
    '## Core Components (Button / Card / Input)',
    '## Hero/Layout Skeleton'
  ];
  for (const heading of required) {
    if (!markdown.includes(heading)) {
      return fallback;
    }
  }
  return markdown;
}

function sanitizeThemeTokensJson(value: unknown, fallback: unknown) {
  const parsed = coerceJsonObject(value);
  if (!parsed) {
    return fallback;
  }
  const hasRequiredTopLevel = Boolean(parsed.color && parsed.typography && parsed.spacing);
  if (!hasRequiredTopLevel) {
    return fallback;
  }
  return parsed;
}

function coerceJsonObject(value: unknown): Record<string, unknown> | null {
  if (!value) {
    return null;
  }
  if (isPlainObject(value)) {
    return value;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) {
      return null;
    }
    try {
      const parsed = JSON.parse(trimmed);
      return isPlainObject(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }
  return null;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function localHeuristicOutput(snapshot: unknown, page: { url: string }): StructuredOutput {
  const snap = snapshot as Snapshot;
  const topColors = snap?.colors?.palette?.slice(0, 8) || [];
  const headingFont = snap?.typography?.families?.[0]?.name || 'system-ui';
  const layoutStyle = snap?.layout?.symmetry || 'mixed';
  const scene3d = snap?.scene3d?.level || 'none';
  const styleTags = inferStyleTags(snap, topColors);

  const reportMarkdown = `# Style Identity
- Source: ${page.url}
- Primary vibe: ${styleTags.primary.join(', ')}
- Secondary vibe: ${styleTags.secondary.join(', ')}
- Layout tendency: ${layoutStyle}

# Visual Language
- Dominant colors: ${topColors.map((c) => c.hex).join(', ') || 'N/A'}
- Heading font candidate: ${headingFont}
- Visual intensity: ${styleTags.intensity}

# Layout Grammar
- Sections: ${(snap?.layout?.sections || []).join(', ') || 'N/A'}
- Grid ratio: ${snap?.layout?.gridUsageRatio ?? 0}
- Flex ratio: ${snap?.layout?.flexUsageRatio ?? 0}

# 3D / Scene Guidance
- Level: ${scene3d}
- Guidance: ${scene3d === 'none' ? 'Use flat layers and depth by shadows only.' : 'Use subtle perspective and controlled depth for hero scene.'}

# Interaction Signature
- Transition count: ${snap?.motion?.transitionCount || 0}
- Animation count: ${snap?.motion?.animationCount || 0}

# Rebuild Constraints
## Must Keep
- Preserve main contrast ratio and color hierarchy.
- Keep spacing rhythm from detected section structure.
- Keep layout tendency as ${layoutStyle}.

## Avoid
- Overriding all colors with a flat palette.
- Ignoring typography hierarchy.

## Can Adjust
- Brand accent hue (while preserving contrast).
- Card corner radius by +/- 2px.

# VIBE_CODING_BRIEF
STYLE_CORE: ${styleTags.primary.join(' + ')}
STYLE_SECONDARY: ${styleTags.secondary.join(' + ')}
LAYOUT_RULES: preserve hierarchy and section rhythm; layout=${layoutStyle}
THREE_D_RULES: ${scene3d}
TOKENS_REF: ./theme-tokens.json

# References
- ./theme-tokens.json
- ./reference-full.png
`;

  const themeTokensJson = localHeuristicThemeTokensJson(snapshot);

  const snippetsMarkdown = '';

  return { reportMarkdown, themeTokensJson, snippetsMarkdown };
}

function buildThemeTokensJsonFromSnapshot(snapshot: unknown) {
  const snap = snapshot as Snapshot;
  const cssVars = snap?.tokens?.cssVars || {};
  const computed = snap?.tokens?.computed || {};

  const pickedPrimary =
    pickCssVarColor(cssVars, [/primary/i, /brand/i, /accent/i, /main/i, /link/i]) ||
    '';
  const pickedSecondary = pickCssVarColor(cssVars, [/secondary/i, /alt/i]);
  const pickedAccent = pickCssVarColor(cssVars, [/accent/i, /highlight/i]);

  const pickedText = pickCssVarColor(cssVars, [/text.*primary/i, /foreground/i, /fg/i, /text/i]) || normalizeCssColor(computed.color);
  const pickedBg = pickCssVarColor(cssVars, [/background/i, /bg/i, /surface/i, /canvas/i]) || normalizeCssColor(computed.backgroundColor);

  // 不再抛错：允许为空，但不使用任何默认值

  const fontFamily = String(computed.fontFamily || '').trim();

  const spacing = pickSpacingFromCssVars(cssVars);
  const spacingKeys = Object.keys(spacing);
  if (spacingKeys.length === 0) {
    const derived = deriveSpacingFromCandidates(snap?.tokens?.spacingCandidates || []);
    if (Object.keys(derived).length > 0) {
      Object.assign(spacing, derived);
    }
  }

  const typography: Record<string, unknown> = {
    fontFamily: {
      ...(fontFamily ? { base: fontFamily, heading: fontFamily } : {})
    }
  };
  // 字体缺失时允许空

  return {
    version: '1.0',
    color: {
      ...(pickedPrimary ? { primary: { 500: pickedPrimary } } : {}),
      ...(pickedSecondary ? { secondary: { 500: pickedSecondary } } : {}),
      ...(pickedAccent ? { accent: { 500: pickedAccent } } : {}),
      ...(pickedText ? { text: { primary: pickedText } } : {}),
      ...(pickedBg ? { background: { base: pickedBg } } : {})
    },
    typography,
    spacing
  };
}

function localHeuristicThemeTokensJson(snapshot: unknown) {
  const snap = snapshot as Snapshot;
  const topColors = snap?.colors?.palette?.slice(0, 8) || [];
  const headingFont = snap?.typography?.families?.[0]?.name || 'system-ui';
  const styleTags = inferStyleTags(snap, topColors);

  return {
    version: '1.0',
    styleTags,
    color: {
      primary: { 500: topColors[0]?.hex || '#3b82f6' },
      secondary: { 500: topColors[1]?.hex || '#8b5cf6' },
      accent: { 500: topColors[2]?.hex || '#22c55e' },
      neutral: { 0: '#ffffff', 1000: '#111827' },
      semantic: {
        success: '#16a34a',
        warning: '#f59e0b',
        danger: '#dc2626',
        info: '#2563eb'
      },
      text: {
        primary: '#111827',
        secondary: '#4b5563',
        inverse: '#ffffff'
      },
      background: {
        base: '#ffffff',
        elevated: '#f9fafb',
        overlay: '#ffffffcc'
      },
      border: {
        default: '#e5e7eb',
        strong: '#9ca3af'
      }
    },
    typography: {
      fontFamily: {
        base: headingFont,
        heading: headingFont,
        mono: 'ui-monospace, SFMono-Regular, Menlo, monospace'
      },
      fontSize: { xs: '12px', sm: '14px', md: '16px', lg: '20px', xl: '28px' },
      fontWeight: { regular: 400, medium: 500, semibold: 600, bold: 700 },
      lineHeight: { tight: 1.2, normal: 1.5, relaxed: 1.7 }
    },
    radius: { sm: '6px', md: '10px', lg: '16px', xl: '24px' },
    shadow: {
      sm: '0 1px 2px rgba(0,0,0,0.08)',
      md: '0 10px 30px rgba(0,0,0,0.12)',
      glow: '0 0 24px rgba(59,130,246,0.35)'
    },
    spacing: { 1: '4px', 2: '8px', 3: '12px', 4: '16px', 6: '24px', 8: '32px' },
    motion: {
      duration: { fast: '120ms', base: '200ms', slow: '320ms' },
      easing: { standard: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }
    }
  };
}

function pickCssVarColor(cssVars: Record<string, string>, patterns: RegExp[]) {
  const entries = Object.entries(cssVars);
  for (const [key, raw] of entries) {
    if (!patterns.some((pattern) => pattern.test(key))) {
      continue;
    }
    const normalized = normalizeCssColor(raw);
    if (normalized) {
      return normalized;
    }
  }
  return '';
}

function normalizeCssColor(raw: unknown) {
  const value = String(raw || '').trim();
  if (!value || value.startsWith('var(')) {
    return '';
  }
  if (/^#([\da-f]{3}|[\da-f]{6}|[\da-f]{8})$/i.test(value)) {
    if (value.length === 4) {
      const r = value[1];
      const g = value[2];
      const b = value[3];
      return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
    }
    return value.slice(0, 7).toLowerCase();
  }
  const m = value.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
  if (m) {
    const r = Number(m[1]).toString(16).padStart(2, '0');
    const g = Number(m[2]).toString(16).padStart(2, '0');
    const b = Number(m[3]).toString(16).padStart(2, '0');
    return `#${r}${g}${b}`.toLowerCase();
  }
  return '';
}

function pickSpacingFromCssVars(cssVars: Record<string, string>) {
  const out: Record<string, string> = {};
  const preferred = [1, 2, 3, 4, 6, 8];
  for (const n of preferred) {
    const patterns = [
      new RegExp(`--(space|spacing|gap|size)[-_]?${n}\\b`, 'i'),
      new RegExp(`--(space|spacing|gap)[-_]?(xs|sm|md|lg|xl)\\b`, 'i')
    ];
    for (const [key, raw] of Object.entries(cssVars)) {
      if (!patterns.some((p) => p.test(key))) {
        continue;
      }
      const value = normalizeCssSize(raw);
      if (value) {
        out[String(n)] = value;
        break;
      }
    }
  }
  return out;
}

function normalizeCssSize(raw: unknown) {
  const value = String(raw || '').trim();
  if (!value || value.startsWith('var(')) {
    return '';
  }
  const pxMatch = value.match(/^(\d+(\.\d+)?)px$/i);
  if (pxMatch) {
    return `${pxMatch[1]}px`;
  }
  const remMatch = value.match(/^(\d+(\.\d+)?)rem$/i);
  if (remMatch) {
    return `${remMatch[1]}rem`;
  }
  return '';
}

function deriveSpacingFromCandidates(candidates: Array<number>) {
  const list = (candidates || []).filter((n) => typeof n === 'number' && isFinite(n) && n > 0);
  if (list.length === 0) {
    return {};
  }
  const unique = [...new Set(list)].sort((a, b) => a - b);
  const keys = ['1', '2', '3', '4', '6', '8'];
  const out: Record<string, string> = {};
  for (let i = 0; i < keys.length && i < unique.length; i += 1) {
    out[keys[i]] = `${Math.round(unique[i])}px`;
  }
  // Require至少 4 个级别，避免过于稀疏
  if (Object.keys(out).length < 4) {
    return {};
  }
  return out;
}

function inferStyleTags(snapshot: Snapshot, topColors: SnapshotColor[]) {
  const avgSaturationSignal = topColors.length >= 3 ? 'high' : 'medium';
  const darkColorCount = topColors.filter((item) => isDarkHex(item.hex)).length;
  const hasStrong3D = snapshot?.scene3d?.level === 'strong';
  const asymmetric = snapshot?.layout?.symmetry === 'asymmetric';

  const primary = ['modern'];
  const secondary: string[] = [];

  if (darkColorCount >= 3 && avgSaturationSignal === 'high') {
    primary.push('cyberpunk');
  }
  if (asymmetric) {
    secondary.push('asymmetric-layout');
  } else {
    secondary.push('symmetric-layout');
  }
  if (hasStrong3D) {
    secondary.push('3d-heavy');
  } else if (snapshot?.scene3d?.level === 'mild') {
    secondary.push('3d-accent');
  }

  return {
    primary,
    secondary,
    intensity: avgSaturationSignal
  };
}

function isDarkHex(hex: string) {
  const match = String(hex).match(/^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i);
  if (!match) {
    return false;
  }
  const r = parseInt(match[1], 16);
  const g = parseInt(match[2], 16);
  const b = parseInt(match[3], 16);
  const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luma < 96;
}

type Pack = { packId: string; files: Record<string, string> };

function buildStylePack(
  structured: StructuredOutput & { __meta?: unknown },
  context: { title: string; url: string; screenshotDataUrl: string; settings: Settings }
): Pack {
  const packId = makePackId(context.url);

  const manifest = {
    spec_version: '1.0',
    pack_id: packId,
    created_at: new Date().toISOString(),
    source: {
      url: context.url,
      title: context.title
    },
    privacy: {
      contains_screenshot: Boolean(context.screenshotDataUrl),
      contains_dom_snapshot: context.settings.privacy.includeDomSnapshotByDefault
    },
    files: {
      report: './style-report.md',
      tokens: './theme-tokens.json',
      reference_full: context.screenshotDataUrl ? './reference-full.png' : null
    }
  };

  const files: Record<string, string> = {
    'style-report.md': structured.reportMarkdown,
    'theme-tokens.json': JSON.stringify(structured.themeTokensJson, null, 2),
    'manifest.json': JSON.stringify(manifest, null, 2)
  };

  if (context.screenshotDataUrl) {
    files['reference-full.png'] = context.screenshotDataUrl;
  }

  return { packId, files };
}

function validateStylePack(pack: Pack) {
  const errors: string[] = [];
  const files = pack?.files || {};
  const required = ['style-report.md', 'theme-tokens.json', 'manifest.json'];

  for (const name of required) {
    if (!files[name]) {
      errors.push(`missing file: ${name}`);
    }
  }

  const report = String(files['style-report.md'] || '');
  if (!report.trim()) {
    errors.push('style-report.md is empty');
  }

  try {
    const tokens = JSON.parse(String(files['theme-tokens.json'] || '{}'));
    if (!tokens.color || !tokens.typography || !tokens.spacing) {
      errors.push('tokens missing color/typography/spacing');
    }
  } catch {
    errors.push('theme-tokens.json is not valid JSON');
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

function makePackId(urlString: string) {
  const now = new Date();
  const ts = now.toISOString().replace(/[-:]/g, '').slice(0, 15);
  let domain = 'unknown';
  try {
    domain = new URL(urlString).hostname;
  } catch {
    domain = 'unknown';
  }
  return `${domain}_${ts}`;
}

async function downloadStylePack(payload: Pack) {
  if (!payload?.packId || !payload?.files) {
    throw new Error('Invalid pack payload.');
  }

  const entries = Object.entries(payload.files) as Array<[string, string]>;
  for (const [fileName, content] of entries) {
    const isPng = fileName.endsWith('.png');
    const url = isPng ? content : `data:text/plain;charset=utf-8,${encodeURIComponent(String(content))}`;

    await chrome.downloads.download({
      url,
      filename: `${payload.packId}/${fileName}`,
      saveAs: false,
      conflictAction: 'uniquify'
    });
  }
}
