import { defineConfig, devices, type ReporterDescription } from '@playwright/test';

const reporter: ReporterDescription[] = [['list'], ['html', { open: 'never' }]];
// In CI, results also stream to TestDino.
if (process.env.TESTDINO_TOKEN)
  reporter.push(['@testdino/playwright', { token: process.env.TESTDINO_TOKEN }]);

export default defineConfig({
  testDir: './tests',
  retries: process.env.CI ? 1 : 0,
  reporter,
  use: {
    baseURL: 'https://storedemo.testdino.com',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    ...(process.env.CI ? [{ name: 'Mobile Chrome', use: { ...devices['Pixel 7'] } }] : []),
  ],
});
