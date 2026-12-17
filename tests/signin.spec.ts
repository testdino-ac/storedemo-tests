import { test, expect } from '@playwright/test';

test('a short password is refused', async ({ page }) => {
  await page.goto('/login');
  await page.getByTestId('login-email-input').fill('dana@example.com');
  await page.getByTestId('login-password-input').fill('abc');
  await page.getByTestId('login-submit-button').click();
  await expect(page.getByTestId('login-password-error')).toBeVisible();
});

test('sign up is linked from the sign in page', async ({ page }) => {
  await page.goto('/login');
  await page.getByTestId('login-signup-link').click();
  await expect(page.getByTestId('signup-title')).toBeVisible();
});
