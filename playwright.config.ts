import { defineConfig, devices, type ReporterDescription } from '@playwright/test';

const reporter: ReporterDescription[] = [['list'], ['html', { open: 'never' }]];
// In CI, every run also streams to TestDino.
if (process.env.TESTDINO_TOKEN)
  reporter.push(['@testdino/playwright', { token: process.env.TESTDINO_TOKEN }]);

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  workers: 2,
  retries: process.env.CI ? 2 : 0,
  reporter,
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm start',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
  },
});
