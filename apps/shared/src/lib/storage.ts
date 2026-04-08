import type { Settings } from './settings';

type StoredPayload = {
  settings?: Partial<Settings>;
};

function getChromeStorageLocal(): chrome.storage.LocalStorageArea | undefined {
  const anyGlobal = globalThis as unknown as { chrome?: typeof chrome };
  return anyGlobal.chrome?.storage?.local;
}

export async function loadStoredSettings(): Promise<Partial<Settings> | undefined> {
  const chromeLocal = getChromeStorageLocal();
  if (chromeLocal) {
    const stored = (await chromeLocal.get('settings')) as StoredPayload;
    return stored.settings;
  }

  const raw = globalThis.localStorage?.getItem('styles-extract-plugin:settings');
  if (!raw) {
    return undefined;
  }
  try {
    const parsed = JSON.parse(raw) as StoredPayload;
    return parsed.settings;
  } catch {
    return undefined;
  }
}

export async function saveStoredSettings(settings: Settings): Promise<void> {
  const chromeLocal = getChromeStorageLocal();
  if (chromeLocal) {
    await chromeLocal.set({ settings });
    return;
  }

  globalThis.localStorage?.setItem('styles-extract-plugin:settings', JSON.stringify({ settings }));
}
