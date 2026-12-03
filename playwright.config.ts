import { defineConfig } from '@playwright/test';

const existingUrl = process.env.ALEXFLOW_E2E_URL;

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  timeout: 50_000,
  use: {
    baseURL: existingUrl ?? 'http://localhost:3000',
    serviceWorkers: 'block',
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
  },
  webServer: existingUrl ? undefined : { command: 'npm run dev', url: 'http://localhost:3000', reuseExistingServer: !process.env.CI },
});
