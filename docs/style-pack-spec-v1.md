# Style Pack Export Spec v1.0

## 1. 目标

将单次网页风格提取结果导出为一个可复用、可追溯、可用于 vibe-coding 的标准包，既服务人类阅读，也服务 AI 再生成与资产归档。

## 2. 导出物

### 必需文件
- `style-report.md`
- `theme-tokens.json`
- `style-snippets.md`
- `reference-full.png`
- `manifest.json`

### 可选文件
- `reference-crops/*.png`
- `dom-snapshot.json`
- `prompt-log.json`（默认关闭）

## 3. 目录结构

```text
style-pack/
  manifest.json
  style-report.md
  theme-tokens.json
  style-snippets.md
  reference-full.png
  reference-crops/                # optional
    hero.png
    nav.png
    card-primary.png
  dom-snapshot.json               # optional
  prompt-log.json                 # optional
```

## 4. 命名规则

### 4.1 包目录命名
`{domain}_{yyyyMMdd_HHmmss}_{shortHash}/`

示例：`stripe.com_20260407_142530_a9f3d2/`

### 4.2 文件命名
- 必需文件名固定，便于工具链读取。
- `reference-crops` 内使用语义名：`hero.png`、`pricing-card.png` 等。

## 5. manifest.json 结构

```json
{
  "spec_version": "1.0",
  "pack_id": "stripe.com_20260407_142530_a9f3d2",
  "created_at": "2026-04-07T14:25:30Z",
  "source": {
    "url": "https://stripe.com",
    "domain": "stripe.com",
    "title": "Stripe | Financial Infrastructure",
    "captured_at": "2026-04-07T14:25:20Z",
    "viewport": { "width": 1440, "height": 900 },
    "user_agent": "..."
  },
  "generator": {
    "extension_version": "0.1.0",
    "llm_provider": "openai",
    "model": "gpt-4.1",
    "temperature": 0.2
  },
  "files": {
    "report": "./style-report.md",
    "tokens": "./theme-tokens.json",
    "snippets": "./style-snippets.md",
    "reference_full": "./reference-full.png",
    "reference_crops": "./reference-crops/"
  },
  "privacy": {
    "contains_screenshot": true,
    "contains_page_text_excerpt": false,
    "pii_redaction_enabled": false
  },
  "integrity": {
    "sha256": {
      "style-report.md": "xxx",
      "theme-tokens.json": "xxx",
      "style-snippets.md": "xxx",
      "reference-full.png": "xxx"
    }
  }
}
```

## 6. style-report.md 结构

固定一级标题顺序：
1. `# Style Identity`
2. `# Visual Language`
3. `# Layout Grammar`
4. `# 3D / Scene Guidance`
5. `# Interaction Signature`
6. `# Rebuild Constraints`
7. `# VIBE_CODING_BRIEF`
8. `# References`

约束：
- `# Rebuild Constraints` 必含：`Must Keep`、`Avoid`、`Can Adjust`。
- `# References` 必须引用：
  - `./theme-tokens.json`
  - `./style-snippets.md`
  - `./reference-full.png`

## 7. theme-tokens.json 最小结构

必须包含至少以下顶层字段：
- `version`
- `color`
- `typography`
- `radius`
- `shadow`
- `spacing`
- `motion`（可选但推荐）

其中 `color` 至少应含：
- `primary`、`secondary`、`accent`、`neutral`
- `semantic`（`success`/`warning`/`danger`/`info`）
- `text`、`background`、`border`

## 8. style-snippets.md 结构

至少包含以下段落和可复制代码块：
1. `## CSS Variables (:root)`
2. `## Base Typography & Page`
3. `## Core Components (Button / Card / Input)`
4. `## Hero/Layout Skeleton`

## 9. 图片规范

### reference-full.png
- 格式：PNG
- 来源：当前 viewport 可视区域首屏
- 建议体积：`<= 3MB`

### reference-crops
- 最多 6 张（V1）
- 推荐：`hero`、`nav`、`primary-cta`、`card`、`form`、`footer`

## 10. 隐私与安全

导出选项：
- `include_screenshot`（默认开）
- `include_dom_snapshot`（默认关）
- `redact_pii`（默认关）
- `save_prompt_log`（默认关）

安全约束：API Key 不得写入任何导出文件。

## 11. 导出校验

导出前校验：
1. 必需文件存在
2. `manifest.json` 可解析
3. `style-report.md` 包含规定标题
4. `theme-tokens.json` 含 `color + typography + spacing`
5. `style-report.md` 中引用路径有效

## 12. 版本演进

### V1
- 单页首屏
- 单次导出 zip
- 手动触发

### V1.1
- 多屏拼接（full-page）
- 多页面风格融合
- token 转换（CSS Variables / Tailwind / Design Tokens）
