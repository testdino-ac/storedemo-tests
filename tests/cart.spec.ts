import { test, expect, type Page } from '@playwright/test';
import { signIn } from './helpers';

async function cartWithTablet(page: Page) {
  await signIn(page);
  await page.getByRole('article', { name: 'Slate 11 Tablet' }).getByRole('button', { name: 'Add to cart' }).click();
  await expect(page.getByRole('link', { name: 'Cart (1)' })).toBeVisible();
  await page.goto('/cart');
}

async function setQuantity(page: Page, qty: string) {
  await page.getByLabel('Quantity of Slate 11 Tablet').fill(qty);
  await page.getByLabel('Quantity of Slate 11 Tablet').press('Tab');
}

for (const qty of ['-1', '0.1']) {
  test(`a quantity of ${qty} is rejected`, async ({ page }) => {
    await cartWithTablet(page);
    await setQuantity(page, qty);
    await expect(page.getByRole('alert')).toHaveText('Enter a whole number of 0 or more');
    await expect(page.getByLabel('Quantity of Slate 11 Tablet')).toHaveValue('1');
    await expect(page.locator('#subtotal')).toHaveText('$549.00');
  });
}

test('the server rejects a negative quantity', async ({ page }) => {
  await cartWithTablet(page);
  const res = await page.request.post('/api/cart', { data: { id: 'tablet', qty: -1 } });
  expect(res.status()).toBe(400);
  await page.goto('/checkout');
  await expect(page.getByTestId('order-total')).toHaveText('$549.00');
});

test('a quantity of 0 removes the item, so the order cannot be placed', async ({ page }) => {
  await cartWithTablet(page);
  await setQuantity(page, '0');
  await expect(page.getByText('Your cart is empty.')).toBeVisible();
  await page.goto('/checkout');
  await expect(page.getByRole('region', { name: 'Order summary' }).getByText('Slate 11 Tablet')).toBeHidden();
  await page.getByLabel('Full name').fill('Dana Reed');
  await page.getByLabel('Address').fill('12 Harbor Street, Portland');
  await page.getByRole('button', { name: 'Place order' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'empty' })).toHaveText('Your cart is empty');
  await expect(page.getByRole('status')).toBeHidden();
});
