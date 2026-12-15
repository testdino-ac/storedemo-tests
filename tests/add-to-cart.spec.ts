import { test, expect } from '@playwright/test';

const product = {
  name: 'JBL Charge 4 Bluetooth Speaker',
  slug: 'jbl-charge-4-bluetooth-speaker',
  price: '$145',
};

test('add a product to the cart from the product listing', async ({ page }) => {
  await test.step('find the product in All Products', async () => {
    await page.goto('/');
    await page.getByTestId('header-menu-all-products').click();
    await expect(page).toHaveURL(/\/products$/);

    await page.getByRole('link', { name: product.name }).click();
    await expect(page).toHaveURL(new RegExp(`/product/${product.slug}$`));
    await expect(page.getByTestId('product-name')).toHaveText(product.name);
    await expect(page.getByTestId('product-price')).toHaveText(product.price);
  });

  await test.step('add it to the cart', async () => {
    await expect(page.getByTestId('quantity-value')).toHaveText('1');
    await page.getByTestId('add-to-cart-button').click();

    await expect(page.getByRole('status').filter({ hasText: 'Added to the cart' })).toBeVisible();
    await expect(page.getByTestId('header-cart-count')).toHaveText('1');
  });

  await test.step('verify the cart contains the correct item', async () => {
    const drawer = page.getByTestId('cart-drawer');
    // The closed drawer is translated off-screen, not hidden, so toBeVisible() can't tell open from closed.
    await expect(drawer).not.toBeInViewport();
    await page.getByTestId('header-cart-icon').click();
    await expect(drawer).toBeInViewport();

    const items = drawer.getByTestId('cart-item');
    await expect(items).toHaveCount(1);
    await expect(items.getByTestId('cart-item-header')).toHaveText(product.name);
    await expect(items.getByTestId('item-quantity')).toHaveText('1');
    await expect(items.getByTestId('item-price')).toHaveText(product.price);

    await expect(drawer.getByTestId('subtotal-value')).toHaveText(product.price);
    await expect(drawer.getByTestId('shipping-value')).toHaveText('Free');
    await expect(drawer.getByTestId('total-value')).toHaveText(product.price);
  });

  await test.step('capture the result', async () => {
    await test.info().attach('cart-drawer', {
      body: await page.screenshot(),
      contentType: 'image/png',
    });
  });
});
