import { test, expect } from '@playwright/test';

const budget = 900; // milliseconds

test('home page is ready within its time budget', async ({ page }) => {
  const start = Date.now();
  await page.goto('/');
  await expect(page.getByTestId('header-logo')).toBeVisible();

  expect(Date.now() - start, 'time until the header is visible').toBeLessThan(budget);
});
