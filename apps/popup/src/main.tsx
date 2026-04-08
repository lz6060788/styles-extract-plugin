import * as React from 'react';
import { createRoot } from 'react-dom/client';
import { Download, LoaderCircle, Play, Settings2 } from 'lucide-react';
import './index.css';
import { loadStoredSettings } from './lib/storage';

type ProgressMessage = {
  requestId?: string;
  stage?: string;
  progress?: number;
  message?: string;
};

type AnalysisResponse = {
  ok: boolean;
  result?: {
    requestId: string;
    pack: Pack;
    quality?: {
      validation?: {
        valid: boolean;
        errors?: string[];
      };
      llm?: {
        used?: 'remote' | 'heuristic';
        provider?: string;
        model?: string;
        baseUrl?: string;
        error?: string;
      };
    };
  };
  error?: string;
};

type Pack = {
  files: Record<string, string>;
};

type ResultTab = 'report' | 'tokens' | 'snippets' | 'manifest';

function App() {
  const [running, setRunning] = React.useState(false);
  const [progressText, setProgressText] = React.useState('');
  const [resultText, setResultText] = React.useState('');
  const [latestPack, setLatestPack] = React.useState<Pack | null>(null);
  const [modelHint, setModelHint] = React.useState('');
  const [resultTab, setResultTab] = React.useState<ResultTab>('report');
  const [showFullReport, setShowFullReport] = React.useState(false);
  const [reportText, setReportText] = React.useState('');
  const [metaText, setMetaText] = React.useState('');

  React.useEffect(() => {
    function onMessage(message: { type?: string } & ProgressMessage & { payload?: ProgressMessage }) {
      if (message?.type !== 'TASK_PROGRESS') {
        return;
      }

      const payload = message.payload || message;
      const pct = typeof payload.progress === 'number' ? `${payload.progress}%` : '';
      const stage = payload.stage ? `${payload.stage}` : '';
      const text = [stage ? `${stage}` : '', pct ? `(${pct})` : '', payload.message ? `- ${payload.message}` : ''].filter(Boolean).join(' ');
      setProgressText(text);
    }

    chrome.runtime.onMessage.addListener(onMessage);
    return () => chrome.runtime.onMessage.removeListener(onMessage);
  }, []);

  React.useEffect(() => {
    async function loadHint() {
      const stored = await loadStoredSettings();
      const provider = String(stored?.model?.provider || '');
      const model = String(stored?.model?.model || '');
      if (provider || model) {
        setModelHint([provider, model].filter(Boolean).join(' / '));
      }
    }

    void loadHint();
  }, []);

  async function runAnalysis() {
    if (running) {
      return;
    }

    setRunning(true);
    setProgressText('Starting...');
    setResultText('');
    setLatestPack(null);
    setReportText('');
    setMetaText('');
    setShowFullReport(false);

    try {
      const requestId = crypto.randomUUID();
      const response = (await chrome.runtime.sendMessage({ type: 'START_ANALYSIS', requestId })) as AnalysisResponse;
      if (!response?.ok) {
        throw new Error(response?.error || '分析失败');
      }

      setLatestPack(response.result?.pack || null);

      const packFiles = response.result?.pack?.files || {};
      const report = String(packFiles['style-report.md'] || '');

      const validation = response.result?.quality?.validation;
      const llm = response.result?.quality?.llm;

      const validationText = validation?.valid
        ? '\n\n[Validation] style-pack checks passed.'
        : `\n\n[Validation] failed: ${(validation?.errors || []).join(', ')}`;

      const llmText =
        llm?.used === 'remote'
          ? `\n\n[LLM] remote ok: ${(llm.provider || '').trim()} ${(llm.model || '').trim()}`.trimEnd()
          : llm?.used === 'heuristic'
            ? `\n\n[LLM] fallback to heuristic: ${llm.error || 'unknown error'}`
            : '';

      setReportText(report);
      setMetaText(validationText + llmText);
      setResultText('');
      setResultTab('report');
      setProgressText('Done');
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setProgressText('Failed');
      setResultText(message);
    } finally {
      setRunning(false);
    }
  }

  async function downloadPack() {
    if (!latestPack) {
      return;
    }

    await chrome.runtime.sendMessage({
      type: 'DOWNLOAD_STYLE_PACK',
      payload: latestPack
    });
  }

  async function openOptions() {
    await chrome.runtime.openOptionsPage();
  }

  function getActiveResultText() {
    if (!latestPack) {
      return resultText || '—';
    }

    const files = latestPack.files || {};
    if (resultTab === 'tokens') {
      return String(files['theme-tokens.json'] || '—');
    }
    if (resultTab === 'snippets') {
      return String(files['style-snippets.md'] || '—');
    }
    if (resultTab === 'manifest') {
      return String(files['manifest.json'] || '—');
    }

    const baseReport = showFullReport ? reportText : reportText.slice(0, 2000);
    return `${baseReport}${metaText}`;
  }

  return (
    <main className="w-[380px] bg-background text-foreground">
      <div className="border-b border-white/10 bg-black/30 px-4 py-3">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs uppercase tracking-[0.24em] text-muted-foreground">Styles Extract</div>
            <div className="mt-1 text-sm text-foreground">Popup Console</div>
            {modelHint ? <div className="mt-1 text-xs text-muted-foreground">{modelHint}</div> : null}
          </div>
          <button
            className="inline-flex h-9 items-center justify-center gap-2 rounded-full border border-white/10 bg-black/20 px-3 text-xs text-muted-foreground transition hover:border-primary/30 hover:text-foreground"
            onClick={() => void openOptions()}
            type="button"
          >
            <Settings2 className="h-4 w-4" />
            设置
          </button>
        </div>
      </div>

      <div className="space-y-3 px-4 py-4">
        <div className="rounded-2xl border border-white/10 bg-black/15 p-3 text-xs text-muted-foreground">
          {progressText || 'Ready'}
        </div>

        <div className="flex gap-2">
          <button
            className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full border border-primary/30 bg-primary px-4 text-sm font-medium text-primary-foreground shadow-halo transition hover:brightness-110 disabled:opacity-60"
            onClick={() => void runAnalysis()}
            disabled={running}
            type="button"
          >
            {running ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            {running ? '分析中' : '开始分析'}
          </button>
          <button
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-white/10 bg-black/20 px-4 text-sm text-foreground transition hover:border-primary/30 disabled:opacity-60"
            onClick={() => void downloadPack()}
            disabled={!latestPack || running}
            type="button"
          >
            <Download className="h-4 w-4" />
            下载
          </button>
        </div>

        <div className="rounded-2xl border border-white/10 bg-black/10 p-3">
          <div className="text-xs uppercase tracking-[0.24em] text-muted-foreground">Result</div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              <button
                className={`inline-flex h-8 items-center justify-center rounded-full border px-3 text-xs transition ${
                  resultTab === 'report'
                    ? 'border-primary/40 bg-primary/20 text-foreground'
                    : 'border-white/10 bg-black/20 text-muted-foreground hover:border-primary/30 hover:text-foreground'
                }`}
                onClick={() => setResultTab('report')}
                type="button"
              >
                Report
              </button>
              <button
                className={`inline-flex h-8 items-center justify-center rounded-full border px-3 text-xs transition ${
                  resultTab === 'tokens'
                    ? 'border-primary/40 bg-primary/20 text-foreground'
                    : 'border-white/10 bg-black/20 text-muted-foreground hover:border-primary/30 hover:text-foreground'
                }`}
                onClick={() => setResultTab('tokens')}
                disabled={!latestPack}
                type="button"
              >
                Tokens
              </button>
              <button
                className={`inline-flex h-8 items-center justify-center rounded-full border px-3 text-xs transition ${
                  resultTab === 'snippets'
                    ? 'border-primary/40 bg-primary/20 text-foreground'
                    : 'border-white/10 bg-black/20 text-muted-foreground hover:border-primary/30 hover:text-foreground'
                }`}
                onClick={() => setResultTab('snippets')}
                disabled={!latestPack}
                type="button"
              >
                Snippets
              </button>
              <button
                className={`inline-flex h-8 items-center justify-center rounded-full border px-3 text-xs transition ${
                  resultTab === 'manifest'
                    ? 'border-primary/40 bg-primary/20 text-foreground'
                    : 'border-white/10 bg-black/20 text-muted-foreground hover:border-primary/30 hover:text-foreground'
                }`}
                onClick={() => setResultTab('manifest')}
                disabled={!latestPack}
                type="button"
              >
                Manifest
              </button>
            </div>
            {resultTab === 'report' && latestPack ? (
              <button
                className="inline-flex h-8 items-center justify-center rounded-full border border-white/10 bg-black/20 px-3 text-xs text-muted-foreground transition hover:border-primary/30 hover:text-foreground"
                onClick={() => setShowFullReport((value) => !value)}
                type="button"
              >
                {showFullReport ? '收起' : '展开'}
              </button>
            ) : null}
          </div>
          <pre className="mt-2 max-h-[380px] overflow-auto whitespace-pre-wrap rounded-xl border border-white/10 bg-black/20 p-3 text-xs leading-6 text-[#f7dcc9]">
            {getActiveResultText()}
          </pre>
        </div>
      </div>
    </main>
  );
}

createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
