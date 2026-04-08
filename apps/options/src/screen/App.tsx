import * as React from 'react';
import { generateId } from 'ai';
import { DatabaseZap, Eye, Image as ImageIcon, KeyRound, LoaderCircle, PlugZap, ScanSearch, Sparkles, Waypoints } from 'lucide-react';
import { AI_VENDORS, getVendor } from '../adapters';
import type { ModelTag } from '../adapters/types';
import { FieldBlock, InsightRow, MetricChip, SectionHeader, ToggleCard } from '../components/layout';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Select, SelectItem } from '../components/ui/select';
import { Switch } from '../components/ui/switch';
import { defaultSettings, mergeSettings, type Settings } from '../lib/settings';
import { loadStoredSettings, saveStoredSettings } from '../lib/storage';

function tagLabel(tag: ModelTag) {
  if (tag === 'vision') {
    return 'Vision';
  }
  return 'Text';
}

function tagVariant(tag: ModelTag) {
  if (tag === 'vision') {
    return 'vision' as const;
  }
  return 'text' as const;
}

function uniqTags(tags: ModelTag[]) {
  return Array.from(new Set(tags));
}

export function App() {
  const previewId = React.useMemo(() => generateId().slice(0, 12), []);
  const [settings, setSettings] = React.useState<Settings>(defaultSettings);
  const [ready, setReady] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [testing, setTesting] = React.useState(false);
  const [status, setStatus] = React.useState('');

  const vendor = getVendor(settings.model.provider) ?? AI_VENDORS[0];
  const remoteModelEnabled = vendor.apiStyle !== 'local';
  const vendorModels = vendor.models;

  const selectedModel = vendorModels.find((item) => item.id === settings.model.model);
  const modelTags = uniqTags(selectedModel?.tags ?? (remoteModelEnabled ? (['text'] as ModelTag[]) : (['text'] as ModelTag[])));

  React.useEffect(() => {
    async function init() {
      try {
        const storedSettings = await loadStoredSettings();
        setSettings(mergeSettings(defaultSettings, storedSettings));
      } finally {
        setReady(true);
      }
    }

    void init();
  }, []);

  React.useEffect(() => {
    setSettings((current) => {
      const nextVendor = getVendor(current.model.provider);
      if (!nextVendor) {
        return current;
      }

      const allowBaseUrl = Boolean(nextVendor.allowCustomBaseUrl);
      const baseUrl = allowBaseUrl ? current.model.baseUrl : nextVendor.defaultBaseUrl;
      const chosenModel = nextVendor.models.find((item) => item.id === current.model.model);
      const fallbackModel = nextVendor.defaultModelId || nextVendor.models[0]?.id || current.model.model;
      const model = chosenModel ? current.model.model : fallbackModel;

      if (baseUrl === current.model.baseUrl && model === current.model.model) {
        return current;
      }

      return {
        ...current,
        model: {
          ...current.model,
          baseUrl,
          model
        }
      };
    });
  }, [settings.model.provider]);

  const payloadSignals = [
    settings.privacy.includeScreenshotByDefault ? 'screenshot: on' : 'screenshot: off',
    settings.privacy.includeDomSnapshotByDefault ? 'dom snapshot: on' : 'dom snapshot: off',
    remoteModelEnabled ? `vendor: ${vendor.id}` : 'vendor: local heuristic',
    remoteModelEnabled ? `tags: ${modelTags.join(', ')}` : 'tags: text'
  ];

  const promptPreview = [
    `session=${previewId}`,
    `model=${settings.model.model || 'unset'}`,
    `base=${settings.model.baseUrl || 'unset'}`,
    `signals=${payloadSignals.join(' | ')}`
  ].join('\n');

  async function saveSettings() {
    setSaving(true);
    setStatus('');

    try {
      await saveStoredSettings(settings);
      setStatus('设置已保存');
      window.setTimeout(() => setStatus(''), 1800);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : '保存失败');
    } finally {
      setSaving(false);
    }
  }

  async function testConnectivity() {
    if (testing) {
      return;
    }

    setTesting(true);
    try {
      if (!remoteModelEnabled) {
        window.alert('当前为本地启发式模式，无需测试连通性。');
        return;
      }

      const baseUrl = String(settings.model.baseUrl || '').trim();
      if (!baseUrl) {
        throw new Error('Base URL 为空。');
      }

      const apiKey = String(settings.model.apiKey || '').trim();
      if (!apiKey) {
        throw new Error('API Key 为空。');
      }

      const model = String(settings.model.model || vendor.defaultModelId || '').trim();
      if (!model) {
        throw new Error('Model 为空。');
      }

      const url = `${baseUrl.replace(/\/$/, '')}/chat/completions`;
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 12000);

      let responseText = '';
      try {
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`
          },
          body: JSON.stringify({
            model,
            temperature: 0,
            max_tokens: 12,
            messages: [{ role: 'user', content: 'ping' }]
          }),
          signal: controller.signal
        });

        responseText = await response.text();
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}${responseText ? `: ${responseText.slice(0, 240)}` : ''}`);
        }
      } finally {
        window.clearTimeout(timeoutId);
      }

      window.alert(`连通性测试成功。\nVendor: ${vendor.label}\nModel: ${model}\nEndpoint: ${url}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      window.alert(`连通性测试失败：${message}`);
    } finally {
      setTesting(false);
    }
  }

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-mesh" />
        <div className="absolute inset-x-0 top-0 h-72 bg-[radial-gradient(circle_at_top,rgba(255,181,117,0.18),transparent_58%)]" />
        <div className="absolute inset-x-0 bottom-0 h-64 bg-[linear-gradient(180deg,transparent,rgba(4,4,5,0.72))]" />
        <div className="relative mx-auto flex min-h-screen max-w-6xl flex-col gap-6 px-6 py-8 lg:px-8">
          <header className="grid gap-6 rounded-[32px] border border-border bg-card/90 p-6 shadow-panel backdrop-blur-xl lg:grid-cols-[1.35fr_0.85fr]">
            <section className="space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs uppercase tracking-[0.28em] text-primary">
                <Sparkles className="h-3.5 w-3.5" />
                Style Extraction Control Room
              </div>
              <div className="space-y-3">
                <h1 className="max-w-2xl font-display text-4xl leading-tight text-foreground lg:text-5xl">
                  工程化设置页，按厂商适配器拆分模型通道。
                </h1>
                <p className="max-w-2xl text-sm leading-7 text-muted-foreground">
                  模型列表由适配器提供，并用 Tag 标注是否支持图像理解（Vision）。后台仍使用 OpenAI-compatible 的 /chat/completions 调用方式。
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <MetricChip icon={<Waypoints className="h-4 w-4" />} label="厂商" value={vendor.label} />
                <MetricChip icon={<DatabaseZap className="h-4 w-4" />} label="会话" value={previewId} />
                <MetricChip icon={<ScanSearch className="h-4 w-4" />} label="状态" value={ready ? 'Ready' : 'Loading'} />
              </div>
            </section>

            <section className="rounded-[28px] border border-white/10 bg-black/20 p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase tracking-[0.24em] text-muted-foreground">Analysis Brief</span>
                <span className="rounded-full border border-accent/30 bg-accent/10 px-2.5 py-1 text-xs text-accent">{remoteModelEnabled ? 'AI Route' : 'Heuristic Route'}</span>
              </div>
              <pre className="mt-4 overflow-hidden rounded-3xl border border-white/10 bg-black/30 p-4 font-mono text-xs leading-6 text-[#f7dcc9]">
                {promptPreview}
              </pre>
              <div className="mt-4 flex flex-wrap gap-2">
                {modelTags.map((tag) => (
                  <Badge key={tag} variant={tagVariant(tag)}>
                    {tagLabel(tag)}
                  </Badge>
                ))}
              </div>
              <div className="mt-4 grid gap-3 text-sm text-muted-foreground">
                <InsightRow icon={<KeyRound className="h-4 w-4" />} text={remoteModelEnabled ? '远端模型可用时，分析报告优先调用接口生成。' : '当前仅使用本地启发式规则生成 style-pack。'} />
                <InsightRow icon={<Eye className="h-4 w-4" />} text={settings.privacy.includeDomSnapshotByDefault ? 'DOM 快照已启用，用于布局与组件特征提取。' : 'DOM 快照已关闭，仅保留截图或本地结构。'} />
                <InsightRow icon={<ImageIcon className="h-4 w-4" />} text={settings.privacy.includeScreenshotByDefault ? '截图会随分析流程采集，可导出参考图。' : '截图采集已关闭，导出包将不包含参考图。'} />
              </div>
            </section>
          </header>

          <div className="grid gap-6 lg:grid-cols-[1.12fr_0.88fr]">
            <section className="rounded-[32px] border border-border bg-card/90 p-6 shadow-panel backdrop-blur-xl">
              <SectionHeader
                eyebrow="Model Routing"
                title="模型与接口"
                description="通过适配器统一不同模型厂商，并用 Tag 明确是否支持 Vision。"
              />
              <div className="mt-6 grid gap-5">
                <FieldBlock label="Vendor" description="切换调用厂商；各厂商 baseUrl 与候选模型由适配器提供。">
                  <Select
                    value={settings.model.provider}
                    onValueChange={(value) =>
                      setSettings((current) => ({
                        ...current,
                        model: {
                          ...current.model,
                          provider: value as Settings['model']['provider']
                        }
                      }))
                    }
                  >
                    {AI_VENDORS.map((item) => (
                      <SelectItem key={item.id} value={item.id} rightSlot={item.apiStyle === 'local' ? 'Local' : 'OpenAI'}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </Select>
                  <p className="mt-2 text-xs text-muted-foreground">{vendor.description}</p>
                </FieldBlock>

                <div className="grid gap-5 md:grid-cols-2">
                  <FieldBlock label="Model" description="优先从列表选择；如需自定义可在下方输入。">
                    {vendorModels.length ? (
                      <Select
                        value={settings.model.model}
                        onValueChange={(value) =>
                          setSettings((current) => ({
                            ...current,
                            model: {
                              ...current.model,
                              model: value
                            }
                          }))
                        }
                        placeholder="选择模型"
                      >
                        {vendorModels.map((model) => (
                          <SelectItem
                            key={model.id}
                            value={model.id}
                            rightSlot={model.tags.includes('vision') ? <Badge variant="vision">Vision</Badge> : <Badge variant="text">Text</Badge>}
                          >
                            {model.label}
                          </SelectItem>
                        ))}
                      </Select>
                    ) : (
                      <Input
                        value={settings.model.model}
                        onChange={(event) =>
                          setSettings((current) => ({
                            ...current,
                            model: {
                              ...current.model,
                              model: event.target.value
                            }
                          }))
                        }
                        placeholder="填写模型名"
                        disabled={!vendor.allowCustomModel}
                      />
                    )}
                    {vendor.allowCustomModel ? (
                      <div className="mt-3 rounded-2xl border border-white/10 bg-black/10 p-3">
                        <div className="text-xs text-muted-foreground">自定义模型名</div>
                        <Input
                          className="mt-2 h-11"
                          value={settings.model.model}
                          onChange={(event) =>
                            setSettings((current) => ({
                              ...current,
                              model: {
                                ...current.model,
                                model: event.target.value
                              }
                            }))
                          }
                          placeholder="例如：gpt-4o-mini / deepseek-chat / vendor/model"
                        />
                      </div>
                    ) : null}
                  </FieldBlock>

                  <FieldBlock label="Base URL" description="后台将请求 {baseUrl}/chat/completions。">
                    <Input
                      value={settings.model.baseUrl}
                      onChange={(event) =>
                        setSettings((current) => ({
                          ...current,
                          model: {
                            ...current.model,
                            baseUrl: event.target.value
                          }
                        }))
                      }
                      placeholder={vendor.defaultBaseUrl || 'https://.../v1'}
                      disabled={!remoteModelEnabled || !vendor.allowCustomBaseUrl}
                    />
                    {!vendor.allowCustomBaseUrl && vendor.defaultBaseUrl ? (
                      <div className="mt-3 rounded-2xl border border-white/10 bg-black/10 p-3 text-xs text-muted-foreground">
                        {vendor.defaultBaseUrl}
                      </div>
                    ) : null}
                  </FieldBlock>
                </div>

                <FieldBlock label="API Key" description="仅保存在浏览器本地存储。">
                  <Input
                    type="password"
                    value={settings.model.apiKey}
                    onChange={(event) =>
                      setSettings((current) => ({
                        ...current,
                        model: {
                          ...current.model,
                          apiKey: event.target.value
                        }
                      }))
                    }
                    placeholder={remoteModelEnabled ? 'sk-...' : '本地模式无需填写'}
                    disabled={!remoteModelEnabled}
                  />
                </FieldBlock>
              </div>
            </section>

            <section className="space-y-6">
              <div className="rounded-[32px] border border-border bg-card/90 p-6 shadow-panel backdrop-blur-xl">
                <SectionHeader
                  eyebrow="Capture Strategy"
                  title="采集开关"
                  description="这些选项影响后台分析流程中的截图捕获与 DOM 提取阶段。"
                />
                <div className="mt-6 grid gap-4">
                  <ToggleCard
                    icon={<ImageIcon className="h-4 w-4" />}
                    title="默认采集截图"
                    description="用于生成 reference-full.png 并辅助视觉回顾。"
                    checked={settings.privacy.includeScreenshotByDefault}
                    onCheckedChange={(checked) =>
                      setSettings((current) => ({
                        ...current,
                        privacy: {
                          ...current.privacy,
                          includeScreenshotByDefault: checked
                        }
                      }))
                    }
                    rightSlot={<Switch checked={settings.privacy.includeScreenshotByDefault} onCheckedChange={(checked) => setSettings((current) => ({ ...current, privacy: { ...current.privacy, includeScreenshotByDefault: checked } }))} />}
                  />
                  <ToggleCard
                    icon={<Eye className="h-4 w-4" />}
                    title="默认采集 DOM 快照"
                    description="提取布局、色板、排版、组件计数与动效特征。"
                    checked={settings.privacy.includeDomSnapshotByDefault}
                    onCheckedChange={(checked) =>
                      setSettings((current) => ({
                        ...current,
                        privacy: {
                          ...current.privacy,
                          includeDomSnapshotByDefault: checked
                        }
                      }))
                    }
                    rightSlot={<Switch checked={settings.privacy.includeDomSnapshotByDefault} onCheckedChange={(checked) => setSettings((current) => ({ ...current, privacy: { ...current.privacy, includeDomSnapshotByDefault: checked } }))} />}
                  />
                </div>
              </div>

              <div className="rounded-[32px] border border-border bg-card/90 p-6 shadow-panel backdrop-blur-xl">
                <SectionHeader
                  eyebrow="Delivery"
                  title="保存配置"
                  description="设置写入 chrome.storage.local，弹出页与后台脚本会读取最新值。"
                />
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <Button onClick={() => void saveSettings()} size="lg" disabled={!ready || saving}>
                    {saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                    {saving ? '正在保存' : '保存设置'}
                  </Button>
                  <Button variant="secondary" size="lg" onClick={() => void testConnectivity()} disabled={!ready || saving || testing}>
                    {testing ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <PlugZap className="h-4 w-4" />}
                    {testing ? '测试中' : '测试连通性'}
                  </Button>
                  <Button variant="secondary" size="lg" onClick={() => setSettings(defaultSettings)} disabled={saving}>
                    恢复默认
                  </Button>
                  <span className="text-sm text-muted-foreground">{status || '保存后立即生效'}</span>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}

