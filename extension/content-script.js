chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'PING_CONTENT_SCRIPT') {
    sendResponse({ ok: true });
    return false;
  }

  if (message?.type === 'CAPTURE_FULL_PAGE') {
    captureFullPage()
      .then((dataUrl) => sendResponse({ ok: true, dataUrl }))
      .catch((error) => sendResponse({ ok: false, error: String(error?.message || error) }));
    return true;
  }

  if (message?.type !== 'EXTRACT_DOM_SNAPSHOT') {
    return false;
  }

  try {
    const data = extractDomSnapshot();
    sendResponse({ ok: true, data });
  } catch (error) {
    sendResponse({ ok: false, error: error.message });
  }

  return true;
});

function extractDomSnapshot() {
  const body = document.body;
  const allElements = Array.from(document.querySelectorAll('*'));

  const textColorCounts = new Map();
  const bgColorCounts = new Map();
  const fontCounts = new Map();
  const fontSizeCounts = new Map();
  const fontWeightCounts = new Map();

  let gridCount = 0;
  let flexCount = 0;
  let transitionCount = 0;
  let animationCount = 0;

  for (const el of allElements.slice(0, 2500)) {
    const style = window.getComputedStyle(el);

    incr(textColorCounts, toHex(style.color));
    incr(bgColorCounts, toHex(style.backgroundColor));
    incr(fontCounts, style.fontFamily.split(',')[0]?.trim() || 'unknown');
    incr(fontSizeCounts, parseInt(style.fontSize, 10) || 0);
    incr(fontWeightCounts, parseInt(style.fontWeight, 10) || 400);

    if (style.display === 'grid') {
      gridCount += 1;
    }
    if (style.display === 'flex' || style.display === 'inline-flex') {
      flexCount += 1;
    }
    if (style.transitionDuration && style.transitionDuration !== '0s') {
      transitionCount += 1;
    }
    if (style.animationName && style.animationName !== 'none') {
      animationCount += 1;
    }
  }

  const sectionSelectors = ['header', 'main', 'aside', 'footer', 'nav', 'section'];
  const sections = [];
  for (const selector of sectionSelectors) {
    if (document.querySelector(selector)) {
      sections.push(selector === 'aside' ? 'sidebar' : selector);
    }
  }

  const symmetry = detectSymmetry();
  const tokens = extractThemeTokens();

  return {
    meta: {
      url: location.href,
      title: document.title,
      viewport: { width: window.innerWidth, height: window.innerHeight }
    },
    tokens,
    colors: {
      palette: topEntries(mergeColorMaps(textColorCounts, bgColorCounts), 12).map(([hex, count]) => ({
        hex,
        weight: count
      }))
    },
    typography: {
      families: topEntries(fontCounts, 8).map(([name, ratio]) => ({ name, ratio })),
      sizes: topEntries(fontSizeCounts, 8).map(([px, count]) => ({ px: Number(px), count })),
      weights: topEntries(fontWeightCounts, 8).map(([weight, count]) => ({ weight: Number(weight), count }))
    },
    layout: {
      containerMaxWidth: estimateContainerWidth(body),
      gridUsageRatio: safeRatio(gridCount, allElements.length),
      flexUsageRatio: safeRatio(flexCount, allElements.length),
      sections,
      symmetry
    },
    components: {
      buttonCount: document.querySelectorAll('button, [role="button"], .btn').length,
      cardCount: document.querySelectorAll('[class*="card" i], article').length,
      formCount: document.querySelectorAll('form').length,
      navCount: document.querySelectorAll('nav').length
    },
    motion: {
      transitionCount,
      animationCount,
      commonDurationsMs: []
    },
    scene3d: {
      level: detect3DLevel(allElements),
      evidence: []
    }
  };
}

async function captureFullPage() {
  const dpr = window.devicePixelRatio || 1;
  const totalHeight = Math.max(
    document.documentElement.scrollHeight,
    document.body?.scrollHeight || 0,
    document.documentElement.clientHeight
  );
  const viewportHeight = window.innerHeight;
  const viewportWidth = window.innerWidth;
  const originalY = window.scrollY;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(viewportWidth * dpr);
  canvas.height = Math.round(totalHeight * dpr);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas2D not available for stitching.');
  }

  const steps = Math.max(1, Math.ceil(totalHeight / viewportHeight));
  for (let i = 0; i < steps; i += 1) {
    const y = Math.min(i * viewportHeight, Math.max(0, totalHeight - viewportHeight));
    window.scrollTo(0, y);
    await new Promise((resolve) => setTimeout(resolve, 140));
    const shot = (await chrome.runtime.sendMessage({ type: 'CAPTURE_VISIBLE_REQUEST' })) || {};
    const url = String(shot?.dataUrl || '');
    if (!shot?.ok || !url) {
      throw new Error('Visible capture failed.');
    }
    const img = await loadImage(url);
    const drawY = Math.round(y * dpr);
    ctx.drawImage(img, 0, 0, canvas.width, Math.round(viewportHeight * dpr), 0, drawY, canvas.width, Math.round(viewportHeight * dpr));
  }

  window.scrollTo(0, originalY);
  return canvas.toDataURL('image/png');
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(new Error('Image load failed'));
    img.src = src;
  });
}

function extractThemeTokens() {
  const cssVars = extractRootCssVariables();
  const computed = extractComputedBasics();
  const spacingCandidates = extractSpacingCandidates();
  return { cssVars, computed, spacingCandidates };
}

function extractRootCssVariables() {
  const cssVars = {};
  const style = getComputedStyle(document.documentElement);
  for (let i = 0; i < style.length; i += 1) {
    const name = style[i];
    if (!name || !name.startsWith('--')) {
      continue;
    }
    const value = style.getPropertyValue(name).trim();
    if (value) {
      cssVars[name] = value;
    }
  }
  return cssVars;
}

function extractComputedBasics() {
  const body = document.body;
  const style = body ? getComputedStyle(body) : null;
  if (!style) {
    return {};
  }
  return {
    fontFamily: style.fontFamily || '',
    fontSize: style.fontSize || '',
    fontWeight: style.fontWeight || '',
    color: toHex(style.color),
    backgroundColor: toHex(style.backgroundColor)
  };
}

function extractSpacingCandidates() {
  const values = [];
  const elements = Array.from(document.querySelectorAll('*, *::before, *::after')).slice(0, 1500);
  for (const el of elements) {
    const style = getComputedStyle(el);
    pushPx(values, style.marginTop);
    pushPx(values, style.marginRight);
    pushPx(values, style.marginBottom);
    pushPx(values, style.marginLeft);
    pushPx(values, style.paddingTop);
    pushPx(values, style.paddingRight);
    pushPx(values, style.paddingBottom);
    pushPx(values, style.paddingLeft);
    pushPx(values, style.gap);
    pushPx(values, style.rowGap);
    pushPx(values, style.columnGap);
  }
  const unique = [...new Set(values.filter((n) => n > 0 && isFinite(n)))];
  unique.sort((a, b) => a - b);
  return unique.slice(0, 12);
}

function pushPx(arr, raw) {
  const v = Number(String(raw || '').replace('px', '').trim());
  if (!Number.isNaN(v)) {
    arr.push(v);
  }
}

function incr(map, key) {
  if (!key || key === 'transparent' || key === '#00000000') {
    return;
  }
  map.set(key, (map.get(key) || 0) + 1);
}

function topEntries(map, size) {
  return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, size);
}

function safeRatio(numerator, denominator) {
  if (!denominator) {
    return 0;
  }
  return Number((numerator / denominator).toFixed(3));
}

function estimateContainerWidth(root) {
  if (!root) {
    return undefined;
  }
  const candidates = Array.from(document.querySelectorAll('main, .container, [class*="container" i]'));
  const widths = candidates
    .map((node) => node.getBoundingClientRect().width)
    .filter((value) => value > 0)
    .sort((a, b) => b - a);
  return widths[0] ? Math.round(widths[0]) : undefined;
}

function detectSymmetry() {
  const main = document.querySelector('main') || document.body;
  const rect = main.getBoundingClientRect();
  if (!rect.width) {
    return 'mixed';
  }

  const children = Array.from(main.children).slice(0, 60);
  let centeredCount = 0;
  for (const child of children) {
    const r = child.getBoundingClientRect();
    const centerDelta = Math.abs((r.left + r.width / 2) - (window.innerWidth / 2));
    if (centerDelta < window.innerWidth * 0.08) {
      centeredCount += 1;
    }
  }

  const ratio = safeRatio(centeredCount, children.length || 1);
  if (ratio > 0.7) {
    return 'symmetric';
  }
  if (ratio < 0.3) {
    return 'asymmetric';
  }
  return 'mixed';
}

function detect3DLevel(elements) {
  let count3d = 0;
  for (const el of elements.slice(0, 1200)) {
    const style = getComputedStyle(el);
    if (style.transform && style.transform.includes('matrix3d')) {
      count3d += 2;
    }
    if ((style.transformStyle || '').includes('preserve-3d')) {
      count3d += 2;
    }
    if ((style.perspective || 'none') !== 'none') {
      count3d += 1;
    }
  }

  if (count3d > 20) {
    return 'strong';
  }
  if (count3d > 3) {
    return 'mild';
  }
  return 'none';
}

function mergeColorMaps(...maps) {
  const result = new Map();
  for (const m of maps) {
    for (const [key, value] of m.entries()) {
      result.set(key, (result.get(key) || 0) + value);
    }
  }
  return result;
}

function toHex(color) {
  if (!color || color === 'transparent') {
    return 'transparent';
  }

  const matches = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
  if (!matches) {
    return color;
  }

  const r = Number(matches[1]).toString(16).padStart(2, '0');
  const g = Number(matches[2]).toString(16).padStart(2, '0');
  const b = Number(matches[3]).toString(16).padStart(2, '0');
  return `#${r}${g}${b}`;
}
