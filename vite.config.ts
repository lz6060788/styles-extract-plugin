import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const rootDir = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  root: rootDir,
  base: './',
  plugins: [react()],
  publicDir: false,
  build: {
    emptyOutDir: false,
    outDir: path.resolve(rootDir, 'extension'),
    sourcemap: true,
    rollupOptions: {
      input: {
        options: path.resolve(rootDir, 'options.html'),
        popup: path.resolve(rootDir, 'popup.html'),
        background: path.resolve(rootDir, 'apps/background/src/background.ts')
      },
      output: {
        entryFileNames: (chunk) => {
          if (chunk.name === 'background') {
            return 'background.js';
          }
          return 'assets/[name].js';
        },
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: (assetInfo) => {
          const name = String(assetInfo.name || '');
          if (name === 'options.css') {
            return 'assets/options.css';
          }
          if (name === 'popup.css') {
            return 'assets/popup.css';
          }
          return 'assets/[name]-[hash][extname]';
        }
      }
    }
  }
});
