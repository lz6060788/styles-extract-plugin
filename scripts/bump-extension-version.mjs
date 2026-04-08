import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = fileURLToPath(new URL('..', import.meta.url));
const manifestPath = path.join(rootDir, 'extension', 'manifest.json');

function bumpPatch(version) {
  const parts = String(version || '').trim().split('.');
  if (parts.length !== 3) {
    throw new Error(`Unsupported extension version format: "${version}"`);
  }

  const [major, minor, patch] = parts.map((value) => Number(value));
  if (![major, minor, patch].every((n) => Number.isInteger(n) && n >= 0)) {
    throw new Error(`Invalid extension version: "${version}"`);
  }

  return `${major}.${minor}.${patch + 1}`;
}

const raw = await fs.readFile(manifestPath, 'utf8');
const manifest = JSON.parse(raw);
const nextVersion = bumpPatch(manifest.version);

manifest.version = nextVersion;

await fs.writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
process.stdout.write(`extension/manifest.json version -> ${nextVersion}\n`);
