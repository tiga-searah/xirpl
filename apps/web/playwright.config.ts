import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, devices } from '@playwright/test';

const MOCK_API_PORT = process.env.MOCK_API_PORT || '3618';
const WEB_PORT = process.env.PW_WEB_PORT || '3619';
const BASE_URL = `http://127.0.0.1:${WEB_PORT}`;
const API_URL = `http://127.0.0.1:${MOCK_API_PORT}`;
const hasBuild = existsSync(resolve(import.meta.dirname, 'build/index.js'));

export default defineConfig({
  testDir: './tests',
  testMatch: ['e2e/**/*.spec.ts', 'visual/**/*.spec.ts'],
  outputDir: './test-results/artifacts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [['list']],
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        launchOptions: {
          args: ['--no-sandbox', '--disable-dev-shm-usage'],
        },
      },
    },
  ],
  webServer: [
    {
      command: 'bun tests/fixtures/mock-api.ts',
      url: `${API_URL}/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
      env: {
        MOCK_API_PORT,
      },
    },
    {
      command:
        hasBuild && process.env.PW_SKIP_BUILD === '1'
          ? 'bun build/index.js'
          : 'bun --bun vite build && bun build/index.js',
      url: `${BASE_URL}/`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: {
        NODE_ENV: 'production',
        HOST: '127.0.0.1',
        PORT: WEB_PORT,
        PUBLIC_API_URL: API_URL,
        API_URL,
      },
    },
  ],
});
