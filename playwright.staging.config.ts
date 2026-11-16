import { defineConfig } from '@playwright/test';

// Real staging backend, anonymous/read-only checks only. No stored login session.
export default defineConfig({
  testDir: './staging-e2e',
  workers: 1,
  retries: 0,
  outputDir: 'test-results/staging',
  reporter: [['list'], ['html', { outputFolder: 'playwright-report/staging', open: 'never' }]],
  use: {
    baseURL: 'http://localhost:5173',
    serviceWorkers: 'block',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'node scripts/dev-staging.mjs',
    url: 'http://localhost:5173',
    reuseExistingServer: false,
    timeout: 30000,
  },
});
