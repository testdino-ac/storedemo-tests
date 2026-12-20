import { type Page } from '@playwright/test';

export async function signIn(page: Page) {
  await page.goto('/login');
  await page.getByLabel('Email').fill('dana@example.com');
  await page.getByLabel('Password').fill('demo-store-1');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL('/');
}
