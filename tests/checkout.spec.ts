import { test, expect } from '@playwright/test';
import { signIn } from './helpers';

test('checkout shows the order total', async ({ page }) => {
  await signIn(page);
  await page.getByRole('article', { name: 'Pulse Smart Watch' }).getByRole('button', { name: 'Add to cart' }).click();
  await expect(page.getByRole('link', { name: 'Cart (1)' })).toBeVisible();
  await page.goto('/checkout');
  await expect(page.getByTestId('order-total')).toHaveText('$264.00');
});

test('places an order', async ({ page }) => {
  await signIn(page);
  await page.getByRole('article', { name: 'Glide Wireless Mouse' }).getByRole('button', { name: 'Add to cart' }).click();
  await page.goto('/checkout');
  await page.getByLabel('Full name').fill('Dana Reed');
  await page.getByLabel('Address').fill('12 Harbor Street, Portland');
  await page.getByRole('button', { name: 'Place order' }).click();
  await expect(page.getByRole('status')).toContainText('You paid $54.00');
});
