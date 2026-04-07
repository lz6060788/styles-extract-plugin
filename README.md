# styles-extract-plugin

Chrome extension for extracting webpage design style knowledge and exporting a reusable style-pack for vibe-coding reconstruction.

## Documents

- [Style Pack Export Spec v1.0](./docs/style-pack-spec-v1.md)
- [Extension Data Protocol v1.0](./docs/extension-data-protocol-v1.md)

## MVP Extension (Chrome)

Current MVP lives in `./extension` and supports:

- One-click analysis in popup
- Page screenshot capture (configurable)
- DOM/style snapshot extraction (configurable)
- Structured style-pack generation:
  - `style-report.md`
  - `theme-tokens.json`
  - `style-snippets.md`
  - `manifest.json`
  - `reference-full.png` (if screenshot enabled)
- Model settings page (provider/model/baseUrl/apiKey)
- OpenAI call attempt + local heuristic fallback
- Built-in style-pack validation before download

## Run locally

1. Open Chrome and visit `chrome://extensions`.
2. Enable **Developer mode**.
3. Click **Load unpacked** and select the `extension` directory.
4. Open any webpage and click the extension icon.
5. Click **开始分析** and then **下载 style-pack 文件**.
6. Use extension options to switch model config and privacy defaults.