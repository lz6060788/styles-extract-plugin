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

## Add Vendor / Model

Settings UI is a Vite + React app under `apps/options`, and vendor/model definitions use an adapter list.

### Where to edit

- Vendor adapter types: `apps/options/src/adapters/types.ts`
- Vendor registry: `apps/options/src/adapters/index.ts` (`AI_VENDORS`)
- Vendor implementations: `apps/options/src/adapters/vendors/*.ts`
- Persisted settings shape: `apps/options/src/lib/settings.ts`
- Background request uses OpenAI-compatible `/chat/completions`: `extension/background.js`

### Add a new vendor (adapter)

1. Create a new vendor file under `apps/options/src/adapters/vendors/<vendor>.ts`.
2. Export an `AiVendorAdapter` object:
   - `id`: must match `ProviderId` in `apps/options/src/lib/settings.ts`
   - `apiStyle`: `openai-compatible` or `local`
   - `defaultBaseUrl`: vendor API base URL (ends with `/v1` for most OpenAI-compatible endpoints)
   - `models`: model list for the dropdown
3. Register it in `apps/options/src/adapters/index.ts` by adding it to `AI_VENDORS`.

Current built-in vendors include: OpenAI, Google (Gemini), OpenRouter, Groq, DeepSeek, SiliconFlow, Together, DashScope, xAI, MiniMax, custom OpenAI-compatible, and local heuristic.

Minimal template:

```ts
import type { AiVendorAdapter } from '../types';

export const myVendor: AiVendorAdapter = {
  id: 'my-vendor',
  label: 'My Vendor',
  description: 'OpenAI-compatible gateway.',
  apiStyle: 'openai-compatible',
  defaultBaseUrl: 'https://api.example.com/v1',
  defaultModelId: 'my-model',
  allowCustomModel: true,
  allowCustomBaseUrl: true,
  models: [
    { id: 'my-model', label: 'my-model', tags: ['text'] },
    { id: 'my-vision-model', label: 'my-vision-model', tags: ['vision'] }
  ]
};
```

### Add models under an existing vendor

Edit the vendor file and append to `models`:

- `id`: the exact model string the provider expects
- `label`: display name in UI
- `tags`:
  - `['vision']` if the model supports image understanding
  - `['text']` if it is text-only

### Vision tag behavior

- UI shows a badge based on model `tags`.
- Tag is informational and used for selection clarity; background still calls the OpenAI-compatible endpoint.

### Background compatibility notes

- Any provider except `heuristic` will try remote call if `apiKey` is present.
- For non-OpenAI vendors you must set `baseUrl`; adapter should provide a sensible `defaultBaseUrl`.
