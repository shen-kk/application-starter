import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests',
  testMatch: '*.production.ts',
  workers: 1,
  timeout: 45000,
  outputDir: 'test-results/production',
  use: {
    actionTimeout: 8000,
    baseURL: 'http://127.0.0.1:4183',
    viewport: { width: 1366, height: 900 },
  },
  webServer: [
    { command: 'node tests/serve-built.mjs', url: 'http://127.0.0.1:4183' },
    {
      command: 'node apps/mock/.output/server/index.mjs',
      env: { HOST: '127.0.0.1', PORT: '4185' },
      url: 'http://127.0.0.1:4185/openapi.json',
    },
  ],
})
