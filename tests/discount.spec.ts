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

test('HOLIDAY15 is rejected as expired after 2026-12-20', async ({ page }) => {
  await checkoutWithWatch(page);
  await applyCode(page, 'HOLIDAY15');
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

async function fillShipping(page: Page) {
  await page.getByLabel('Full name').fill('Dana Reed');
  await page.getByLabel('Address').fill('12 Harbor Street, Portland');
}

test('an order is not charged more than the total on screen when the code was removed in another tab', async ({ page, context }) => {
  await checkoutWithWatch(page);
  await applyCode(page, 'SAVE10');
  await expect(page.getByTestId('order-total')).toHaveText('$239.10');

  const other = await context.newPage();
  await other.goto('/checkout');
  await other.getByRole('button', { name: 'Remove' }).click();
  await expect(other.getByTestId('order-total')).toHaveText('$264.00');

  await fillShipping(page);
  await page.getByRole('button', { name: 'Place order' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'changed' })).toHaveText('Your order changed. Check the new total and place the order again.');
  await expect(page.getByRole('status')).toBeHidden();
  await expect(page.getByTestId('order-total')).toHaveText('$264.00');
});

test('an order is not charged more than the total on screen when the cart changed in another tab', async ({ page, context }) => {
  await checkoutWithWatch(page);
  await applyCode(page, 'SAVE10');
  await expect(page.getByTestId('order-total')).toHaveText('$239.10');

  const other = await context.newPage();
  await other.goto('/cart');
  await other.getByLabel('Quantity of Pulse Smart Watch').fill('3');
  await other.getByLabel('Quantity of Pulse Smart Watch').press('Tab');
  await expect(other.locator('#subtotal')).toHaveText('$747.00');

  await fillShipping(page);
  await page.getByRole('button', { name: 'Place order' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'changed' })).toBeVisible();
  await expect(page.getByRole('status')).toBeHidden();
  await expect(page.getByTestId('order-total')).toHaveText('$672.30');
});

test('a code cannot be applied to an empty cart', async ({ page }) => {
  await signIn(page);
  await page.goto('/checkout');
  await applyCode(page, 'WELCOME20');
  await expect(page.getByRole('alert').filter({ hasText: 'cart' })).toHaveText('Add something to your cart before applying a code');
  await expect(page.getByTestId('order-discount')).toBeHidden();
  await expect(page.getByTestId('order-total')).toHaveCSS('color', 'rgb(29, 35, 48)');
});

test('a malformed discount request is a client error, not a server error', async ({ page }) => {
  await signIn(page);
  const res = await page.request.post('/api/discount', { headers: { 'content-type': 'application/json' }, data: Buffer.from('{code:') });
  expect(res.status()).toBe(400);
  expect(await res.json()).toEqual({ error: 'Invalid request' });
});

test('double-clicking Place order places one order without a script error', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', e => errors.push(e));
  await checkoutWithWatch(page);
  await fillShipping(page);
  await page.getByRole('button', { name: 'Place order' }).dblclick();
  await expect(page.getByRole('status')).toContainText('You paid $264.00');
  expect(errors).toEqual([]);
});
