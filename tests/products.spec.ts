import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/products');
});

test('search finds a product by name', async ({ page }) => {
  await page.getByTestId('all-products-search-input').fill('JBL Charge 4');

  await expect(page.getByTestId('all-products-header')).toHaveCount(1);
  await expect(page.getByTestId('all-products-header')).toContainText('JBL Charge 4');
});

test('results count matches the products on the page', async ({ page }) => {
  const label = await page.getByTestId('all-products-results-count').textContent();
  const products = await page.getByTestId('all-products-header').count();

  expect(label).toContain(String(products));
});

test('contact page opens from the footer', async ({ page }) => {
  await page.getByTestId('footer-contact-us').click();

  await expect(page).toHaveURL(/contact/);
});
