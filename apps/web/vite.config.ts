import { Agent as HttpAgent } from 'node:http';
import { Agent as HttpsAgent } from 'node:https';
import adapter from '@sveltejs/adapter-bun';
import { enhancedImages } from '@sveltejs/enhanced-img';
import { sveltekit } from '@sveltejs/kit/vite';
import { svelteDevtools } from '@sveltejs/vite-devtools-svelte';
import tailwindcss from '@tailwindcss/vite';
import { playwright } from '@vitest/browser-playwright';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

export default defineConfig(({ mode }) => {
	const env = loadEnv(mode, import.meta.dirname, '');
	const apiTarget = env.API_INTERNAL_URL || 'http://127.0.0.1:3000';
	const proxyAgent = apiTarget.startsWith('https://')
		? new HttpsAgent({ family: 4, keepAlive: true })
		: new HttpAgent({ family: 4, keepAlive: true });

	return {
		plugins: [
			svelteDevtools(),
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
			proxy: {
				'/api': {
					target: apiTarget,
					changeOrigin: true,
					agent: proxyAgent,
				},
			},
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
		devtools: { apply: 'serve', clientAuth: true },
	};
});
