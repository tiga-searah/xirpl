import { describe, expect, it } from 'bun:test';
import { resolve } from 'node:path';
import type { AuthModel } from '@be/modules/auth/model';
import { SITE_NAME } from '@xirpl/shared';

const WEB_ROOT = resolve(import.meta.dirname, '../..');

describe('SvelteKit 3 workspace foundation', () => {
  it('resolves @xirpl/shared workspace package', () => {
    expect(SITE_NAME).toBe('XI RPL');
  });

  it('resolves @be type imports for App.Locals', () => {
    const locals: App.Locals = {
      user: null as AuthModel['meResponse']['data'] | null,
      isAdmin: false,
    };
    expect(locals.user).toBeNull();
    expect(locals.isAdmin).toBe(false);
  });

  it('configures SvelteKit 3 plugin, #lib subpath imports, and @fe/@be aliases', async () => {
    const viteConfig = await Bun.file(
      resolve(WEB_ROOT, 'vite.config.ts'),
    ).text();
    expect(viteConfig).toContain("'@fe':");
    expect(viteConfig).toContain("'@be':");
    expect(viteConfig).toContain('adapter()');

    const pkg = await Bun.file(resolve(WEB_ROOT, 'package.json')).json();
    expect(pkg.imports?.['#lib/*']).toBe('./src/lib/*');
  });

  it('preserves static assets and app.html FOUC/analytics setup', async () => {
    expect(
      await Bun.file(resolve(WEB_ROOT, 'static/favicon.ico')).exists(),
    ).toBe(true);
    expect(await Bun.file(resolve(WEB_ROOT, 'static/sw.js')).exists()).toBe(
      true,
    );

    const appHtml = await Bun.file(resolve(WEB_ROOT, 'src/app.html')).text();
    expect(appHtml).toContain('<html lang="id"');
    expect(appHtml).toContain('mode-watcher-mode');
    expect(appHtml).toContain('dataset.dayTheme');
    expect(appHtml).toContain(
      'https://analytics-xirpl.tigasearah.my.id/script.js',
    );
    expect(appHtml).toContain('%sveltekit.head%');
    expect(appHtml).toContain('%sveltekit.body%');
  });
});
