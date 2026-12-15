import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import adapter from '@sveltejs/adapter-node';
import { enhancedImages } from '@sveltejs/enhanced-img';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import { createLogger } from 'vite';
import { defineConfig } from 'vitest/config';

function readPackageVersion(path: string): string | undefined {
  try {
    const pkg = JSON.parse(readFileSync(path, 'utf8')) as { version?: string };
    return pkg.version;
  } catch {
    return undefined;
  }
}

const appVersion =
  readPackageVersion(resolve(import.meta.dirname, 'package.json')) ??
  readPackageVersion(resolve(import.meta.dirname, '../../package.json')) ??
  '0.0.0';

const ESC = String.fromCharCode(27);
const viteBannerPattern = new RegExp(
  `(${ESC}\\[\\d+m)?VITE(${ESC}\\[\\d+m)?\\s+v([\\d.]+(?:-[\\w.]+)?)`,
);

const logger = createLogger();
const baseInfo = logger.info.bind(logger);
logger.info = (msg, options) => {
  const formatted = msg.replace(
    viteBannerPattern,
    (_, open = '', close = '', viteVersion: string) =>
      `${open}XIRPL${close} v${appVersion} (Vite v${viteVersion})`,
  );
  baseInfo(formatted, options);
};

export default defineConfig({
  customLogger: logger,
  plugins: [
    tailwindcss(),
    enhancedImages(),
    sveltekit({
      preprocess: vitePreprocess(),
      adapter: adapter(),
    }),
  ],
  resolve: {
    alias: {
      '@fe': resolve(import.meta.dirname, 'src'),
      '@be': resolve(import.meta.dirname, '../api/src'),
    },
  },
  test: {
    include: ['tests/unit/**/*.test.ts', 'tests/integration/**/*.test.ts'],
  },
});
