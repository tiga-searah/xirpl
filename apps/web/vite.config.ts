import adapter from '@sveltejs/adapter-bun';
import { enhancedImages } from '@sveltejs/enhanced-img';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { playwright } from '@vitest/browser-playwright';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';
import pkg from './package.json' with { type: 'json' };

function applyPortlessTld(rawUrl: string, portlessRaw?: string): string {
	if (!portlessRaw || !rawUrl) return rawUrl;
	try {
		const target = new URL(rawUrl);
		const portless = new URL(portlessRaw);
		const tld = portless.hostname.includes('.')
			? portless.hostname.slice(portless.hostname.lastIndexOf('.') + 1)
			: '';
		if (!tld) return rawUrl;
		if (target.hostname.includes('.')) {
			const base = target.hostname.slice(0, target.hostname.lastIndexOf('.'));
			target.hostname = `${base}.${tld}`;
		}
		target.protocol = portless.protocol;
		target.port = portless.port;
		return target.origin;
	} catch {
		return rawUrl;
	}
}

export default defineConfig(({ mode }) => {
	const env = loadEnv(mode, import.meta.dirname, '');
	const portlessUrl = process.env.PORTLESS_URL?.trim();
	if (portlessUrl && env.API_URL) {
		process.env.API_URL = applyPortlessTld(env.API_URL, portlessUrl);
	}

	return {
		define: {
			__APP_VERSION__: JSON.stringify(pkg.version),
		},
		plugins: [
			tailwindcss(),
			enhancedImages(),
			sveltekit({
				compilerOptions: {
					// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
					runes: ({ filename }) =>
						filename.split(/[/\\]/).includes('node_modules') ? undefined : true,
				},
				adapter: adapter(),
			}),
		],
		server: {
			host: env.HOST || '127.0.0.1',
			port: Number(env.PORT) || 5173,
			strictPort: true,
		},
		test: {
			expect: { requireAssertions: true },
			projects: [
				{
					extends: './vite.config.ts',
					test: {
						name: 'client',
						browser: {
							enabled: true,
							provider: playwright(),
							instances: [{ browser: 'chromium', headless: true }],
						},
						include: ['tests/**/*.svelte.{test,spec}.{js,ts}'],
						exclude: ['tests/e2e/**'],
					},
				},

				{
					extends: './vite.config.ts',
					test: {
						name: 'server',
						environment: 'node',
						include: ['tests/**/*.{test,spec}.{js,ts}'],
						exclude: ['tests/**/*.svelte.{test,spec}.{js,ts}', 'tests/e2e/**'],
					},
				},
			],
		},
	};
});
