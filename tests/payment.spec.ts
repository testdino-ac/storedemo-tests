import { test, expect } from '@playwright/test';
import { addToCart, signIn } from './helpers';

test.beforeEach(async ({ page }) => {
  await signIn(page, 'dana');
  await addToCart(page, 'seagate-4tb-external-hard-drive');
});

test('checkout shows the saved address', async ({ page }) => {
  await page.goto('/checkout');
  await expect(page.getByTestId('checkout-address-street')).toHaveText('12 Harbor Street');
});

test('checkout adds shipping to the total', async ({ page }) => {
  await page.route('**/api/cart', route => route.fulfill({ json: { items: 1, boxes: 1, shipping: 4 } }));
  await page.goto('/checkout');
  await expect(page.getByTestId('checkout-total-value')).toHaveText('$89');
});

test('an order can be paid on delivery', async ({ page }) => {
  await page.goto('/checkout');
  await page.getByTestId('checkout-cod-button').click();
  await page.getByTestId('checkout-place-order-button').click();
  await expect(page.getByText('Thank You, Dana!')).toBeVisible();
});
