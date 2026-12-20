import { test, expect, type Page } from '@playwright/test';
import { signIn } from './helpers';

// Codes come from data/discounts.json. The server checks expiry against its own clock.
async function checkoutWithWatch(page: Page) {
  await signIn(page);
  await page.getByRole('article', { name: 'Pulse Smart Watch' }).getByRole('button', { name: 'Add to cart' }).click();
  await expect(page.getByRole('link', { name: 'Cart (1)' })).toBeVisible();
  await page.goto('/checkout');
  await expect(page.getByTestId('order-total')).toHaveText('$264.00');
}

async function applyCode(page: Page, code: string) {
  await page.getByLabel('Discount code').fill(code);
  await page.getByRole('button', { name: 'Apply' }).click();
}

test('a percent code shows the discount and the new total', async ({ page }) => {
  await checkoutWithWatch(page);
  await applyCode(page, 'SAVE10');
  const summary = page.getByRole('region', { name: 'Order summary' });
  await expect(summary.getByText('Discount (SAVE10)')).toBeVisible();
  await expect(page.getByTestId('order-discount')).toHaveText('−$24.90');
  await expect(page.getByTestId('order-total')).toHaveText('$239.10');
  await expect(page.getByTestId('order-total')).toHaveCSS('color', 'rgb(6, 118, 71)');
});

test('the order charges the discounted total', async ({ page }) => {
  await checkoutWithWatch(page);
  await applyCode(page, 'WELCOME20');
  await expect(page.getByTestId('order-total')).toHaveText('$244.00');
  await page.getByLabel('Full name').fill('Dana Reed');
  await page.getByLabel('Address').fill('12 Harbor Street, Portland');
  await page.getByRole('button', { name: 'Place order' }).click();
  await expect(page.getByRole('status')).toContainText('You paid $244.00');
});

test('an expired code is rejected', async ({ page }) => {
  await checkoutWithWatch(page);
  await applyCode(page, 'SUMMER25');
  await expect(page.getByRole('alert').filter({ hasText: 'expired' })).toHaveText('That discount code has expired');
  await expect(page.getByTestId('order-discount')).toBeHidden();
  await expect(page.getByTestId('order-total')).toHaveText('$264.00');
});

test('an unknown code is rejected', async ({ page }) => {
  await checkoutWithWatch(page);
  await applyCode(page, 'NOPE');
  await expect(page.getByRole('alert').filter({ hasText: 'not valid' })).toHaveText('That discount code is not valid');
  await expect(page.getByTestId('order-total')).toHaveText('$264.00');
});

test('removing a code restores the total', async ({ page }) => {
  await checkoutWithWatch(page);
  await applyCode(page, 'SAVE10');
  await expect(page.getByTestId('order-total')).toHaveText('$239.10');
  await page.getByRole('button', { name: 'Remove' }).click();
  await expect(page.getByTestId('order-discount')).toBeHidden();
  await expect(page.getByTestId('order-total')).toHaveText('$264.00');
  await expect(page.getByTestId('order-total')).toHaveCSS('color', 'rgb(29, 35, 48)');
});
