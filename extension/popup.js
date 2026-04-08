const analyzeBtn = document.getElementById('analyzeBtn');
const downloadBtn = document.getElementById('downloadBtn');
const progressText = document.getElementById('progressText');
const resultBox = document.getElementById('resultBox');

let latestPack = null;

chrome.runtime.onMessage.addListener((message) => {
  if (message?.type === 'TASK_PROGRESS') {
    progressText.textContent = `${message.stage} (${message.progress}%) - ${message.message || ''}`;
  }
});

analyzeBtn.addEventListener('click', async () => {
  analyzeBtn.disabled = true;
  downloadBtn.disabled = true;
  latestPack = null;
  resultBox.textContent = '分析中...';

  const requestId = crypto.randomUUID();
  const response = await chrome.runtime.sendMessage({
    type: 'START_ANALYSIS',
    requestId
  });

  analyzeBtn.disabled = false;

  if (!response?.ok) {
    resultBox.textContent = `分析失败: ${response?.error || 'unknown error'}`;
    return;
  }

  latestPack = response.result.pack;
  downloadBtn.disabled = false;

  const report = latestPack.files['style-report.md'] || '';
  const validation = response.result?.quality?.validation;
  const llm = response.result?.quality?.llm;
  const validationText = validation?.valid
    ? '\n\n[Validation] style-pack checks passed.'
    : `\n\n[Validation] failed: ${(validation?.errors || []).join(', ')}`;

  const llmText = llm?.used === 'remote'
    ? `\n\n[LLM] remote ok: ${llm.provider || ''} ${llm.model || ''}`.trimEnd()
    : llm?.used === 'heuristic'
      ? `\n\n[LLM] fallback to heuristic: ${llm.error || 'unknown error'}`
      : '';

  resultBox.textContent = report.slice(0, 1500) + validationText + llmText;
});

downloadBtn.addEventListener('click', async () => {
  if (!latestPack) {
    return;
  }
  downloadBtn.disabled = true;

  const response = await chrome.runtime.sendMessage({
    type: 'DOWNLOAD_STYLE_PACK',
    payload: latestPack
  });

  downloadBtn.disabled = false;
  if (response?.ok) {
    progressText.textContent = '已导出到浏览器下载目录。';
  } else {
    progressText.textContent = `导出失败: ${response?.error || 'unknown error'}`;
  }
});
