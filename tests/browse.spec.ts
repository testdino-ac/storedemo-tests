import { test, expect } from '@playwright/test';

test('home page shows the featured products', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('featured-products-title')).toBeVisible();
  await expect(page.getByTestId('feature-card-header').first()).toBeVisible();
});

test('shop now opens the product list', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('hero-shop-now').click();
  await expect(page.getByTestId('all-products-title')).toBeVisible();
});

test('product list shows every product', async ({ page }) => {
  await page.goto('/products');
  const products = await page.getByTestId('all-products-header').count();
  expect(products).toBe(14);
});

test('search finds a product by name', async ({ page }) => {
  await page.goto('/products');
  await page.getByTestId('all-products-search-input').fill('projector');
  await expect(page.getByTestId('all-products-header')).toHaveText(['Epson EF-100 Smart Portable Projector']);
});

test('search without a match says so', async ({ page }) => {
  await page.goto('/products');
  await page.getByTestId('all-products-search-input').fill('typewriter');
  await expect(page.getByTestId('all-products-results-count')).toHaveText('No products found');
});

test('product page shows the price', async ({ page }) => {
  await page.goto('/product/jbl-charge-4-bluetooth-speaker');
  await expect(page.getByTestId('product-price')).toHaveText('$145');
});

test('contact form can be filled in', async ({ page }) => {
  await page.goto('/contact-us');
  await page.getByTestId('contact-us-subject-input').fill('Delivery');
  await expect(page.getByTestId('contact-us-submit-button')).toBeEnabled();
});
