import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import adapter from '@sveltejs/adapter-bun';
import { enhancedImages } from '@sveltejs/enhanced-img';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import { createLogger, type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

function readSidebarVersion(path: string): string | undefined {
  try {
    const content = readFileSync(path, 'utf8');
    const match = content.match(/\bV(\d+\.\d+\.\d+(?:-[\w.]+)?)\b/);
    return match?.[1];
  } catch {
    return undefined;
  }
}

function readPackageVersion(path: string): string | undefined {
  try {
    const pkg = JSON.parse(readFileSync(path, 'utf8')) as { version?: string };
    return pkg.version;
  } catch {
    return undefined;
  }
}

const appVersion =
  readSidebarVersion(
    resolve(
      import.meta.dirname,
      'src/lib/components/layout/SidebarFooterMeta.svelte',
    ),
  ) ??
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

function devImagesAlias(): Plugin {
  const devImagesPath = resolve(
    import.meta.dirname,
    'src/lib/assets/images.dev.ts',
  );
  const prodImagesPath = resolve(
    import.meta.dirname,
    'src/lib/assets/images.ts',
  );

  return {
    name: 'dev-images-alias',
    enforce: 'pre',
    resolveId(source) {
      if (
        source === '#lib/assets/images.ts' ||
        source === '#lib/assets/images' ||
        source === prodImagesPath
      ) {
        return devImagesPath;
      }
      return null;
    },
  };
}

export default defineConfig(({ command }) => ({
  customLogger: logger,
  plugins: [
    ...(command === 'serve' ? [devImagesAlias()] : []),
    tailwindcss(),
    enhancedImages(),
    sveltekit({
      preprocess: vitePreprocess(),
      adapter: adapter(),
    }),
  ],
  resolve: {
    alias: {
      ...(command === 'serve'
        ? {
            '#lib/assets/images.ts': resolve(
              import.meta.dirname,
              'src/lib/assets/images.dev.ts',
            ),
          }
        : {}),
      '@fe': resolve(import.meta.dirname, 'src'),
      '@be': resolve(import.meta.dirname, '../api/src'),
    },
  },
  optimizeDeps: {
    include: [
      'bits-ui',
      'clsx',
      'mode-watcher',
      'tailwind-merge',
      'tailwind-variants',
    ],
  },
  test: {
    include: ['tests/unit/**/*.test.ts', 'tests/integration/**/*.test.ts'],
  },
}));
