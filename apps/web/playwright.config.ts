import { defineConfig } from '@playwright/test';

export default defineConfig({
	testDir: 'tests/e2e',
	use: {
		baseURL: process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:4173',
	},
	webServer: process.env.PLAYWRIGHT_BASE_URL
		? undefined
		: {
				command: 'bun x vite dev --port 4173 --strictPort --bypass-lock',
				port: 4173,
				reuseExistingServer: !process.env.CI,
			},
	testMatch: '**/*.e2e.{ts,js}',
});
