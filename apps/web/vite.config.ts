import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import adapter from '@sveltejs/adapter-bun';
import { enhancedImages } from '@sveltejs/enhanced-img';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import { createLogger, defineConfig, type Plugin } from 'vite';

function loadLucideIconMap(): Map<string, string> {
  const map = new Map<string, string>();
  const lucideDist = resolve(
    import.meta.dirname,
    'node_modules/@lucide/svelte/dist',
  );
  const sources = [
    'icons/index.js',
    'aliases/aliases.js',
    'aliases/prefixed.js',
    'aliases/suffixed.js',
  ];
  const exportPattern =
    /default\s+as\s+(\w+)\s*\}\s*from\s*['"](?:\.\.\/icons|\.)\/([^'"]+?)(?:\.(?:svelte|js))?['"]/g;

  for (const rel of sources) {
    try {
      const content = readFileSync(resolve(lucideDist, rel), 'utf8');
      for (const match of content.matchAll(exportPattern)) {
        const [, exportName, iconSlug] = match;
        if (exportName && iconSlug && !map.has(exportName)) {
          map.set(exportName, iconSlug);
        }
      }
    } catch {
      // Ignore missing alias files if package layout changes
    }
  }
  return map;
}

function lucideOptimizeImports(): Plugin {
  const iconMap = loadLucideIconMap();
  const importPattern =
    /import\s*\{([^}]+)\}\s*from\s*['"]@lucide\/svelte['"]\s*;?/g;

  return {
    name: 'lucide-optimize-imports',
    enforce: 'pre',
    transform(code, id) {
      if (id.includes('node_modules') || !code.includes('@lucide/svelte')) {
        return null;
      }

      let changed = false;
      const transformed = code.replace(
        importPattern,
        (_, specifiers: string) => {
          const lines: string[] = [];
          const remaining: string[] = [];

          for (const raw of specifiers.split(',')) {
            const part = raw.trim();
            if (!part) continue;
            if (part.startsWith('type ')) {
              remaining.push(part);
              continue;
            }
            const [imported, alias] = part
              .split(/\s+as\s+/)
              .map((s) => s.trim());
            const slug = imported ? iconMap.get(imported) : undefined;
            if (slug) {
              lines.push(
                `import ${alias || imported} from '@lucide/svelte/icons/${slug}';`,
              );
              changed = true;
            } else {
              remaining.push(part);
            }
          }

          if (remaining.length > 0) {
            lines.push(
              `import { ${remaining.join(', ')} } from '@lucide/svelte';`,
            );
          }
          return lines.join('\n');
        },
      );

      return changed ? { code: transformed, map: null } : null;
    },
  };
}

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
    lucideOptimizeImports(),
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
}));
