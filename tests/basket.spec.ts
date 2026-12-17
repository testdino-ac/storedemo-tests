import { test, expect } from '@playwright/test';
import { addToCart } from './helpers';

test('adding a product updates the cart count', async ({ page }) => {
  await addToCart(page, 'rode-nt1-a-condenser-mic');
  await expect(page.getByTestId('header-cart-count')).toHaveText('1');
});

test('changing the quantity updates the total', async ({ page }) => {
  await addToCart(page, 'rode-nt1-a-condenser-mic');
  await page.goto('/cart');
  await page.getByTestId('cart-increment-button').click();
  await expect(page.getByTestId('cart-order-summary-total-value')).toHaveText('$480');
});

test('the total adds up two products', async ({ page }) => {
  await addToCart(page, 'rode-nt1-a-condenser-mic');
  await addToCart(page, 'jbl-charge-4-bluetooth-speaker');
  await page.goto('/cart');
  await expect(page.getByTestId('cart-order-summary-total-value')).toHaveText('$385');
});

test('an empty cart has no checkout button', async ({ page }) => {
  await page.goto('/cart');
  await expect(page.getByTestId('cart-checkout-button')).toBeHidden();
});

test('an empty wishlist offers the shop', async ({ page }) => {
  await page.goto('/wishlist');
  await expect(page.getByTestId('wishlist-empty-title')).toBeVisible();
});
