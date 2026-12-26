import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests',
  testMatch: '*.spec.ts',
  timeout: 45000,
  workers: 1,
  outputDir: 'test-results/dev',
  use: {
    actionTimeout: 10000,
    baseURL: 'http://localhost:5193',
    viewport: { width: 1366, height: 900 },
    colorScheme: 'light',
  },
  webServer: [
    ['admin', 5193],
    ['desktop-web', 1420],
    ['mock', 3001],
  ].map(([app, port]) => ({
    command:
      app === 'admin'
        ? 'pnpm --filter @kit/admin exec vite --mode list-tests --port 5193 --strictPort'
        : 'pnpm dev:' + app,
    url: 'http://localhost:' + port + (app === 'mock' ? '/openapi.json' : ''),
    reuseExistingServer: !process.env.CI,
    timeout: 90000,
  })),
})
