import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { AuthModel } from '@be/modules/auth/model';
import { SITE_NAME } from '@xirpl/shared';
import { describe, expect, it } from 'vitest';
import svelteConfig from '../../svelte.config.js';

const WEB_ROOT = resolve(import.meta.dirname, '../..');

describe('SvelteKit workspace foundation', () => {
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

  it('configures SvelteKit aliases for @fe and @be', () => {
    expect(svelteConfig.kit?.alias).toMatchObject({
      '@fe': 'src',
      '@be': '../api/src',
    });
  });

  it('preserves static assets and app.html FOUC/analytics setup', () => {
    expect(existsSync(resolve(WEB_ROOT, 'static/favicon.ico'))).toBe(true);
    expect(existsSync(resolve(WEB_ROOT, 'static/sw.js'))).toBe(true);

    const appHtml = readFileSync(resolve(WEB_ROOT, 'src/app.html'), 'utf8');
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
