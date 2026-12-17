import { expect, type Page } from '@playwright/test';

/** Signs in with one of the test accounts from the README. */
export async function signIn(page: Page, name: 'dana' | 'sam' | 'mia' | 'lee') {
  await page.goto('/login');
  await page.getByTestId('login-email-input').fill(`${name}@example.com`);
  await page.getByTestId('login-password-input').fill('demo-store-1');
  await page.getByTestId('login-submit-button').click();
  await expect(page.getByTestId('login-title'), 'still on the sign in page').toBeHidden();
}

/** Opens a product page and adds the product to the cart. */
export async function addToCart(page: Page, slug: string) {
  await page.goto(`/product/${slug}`);
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await expect(page.getByText('Added to the cart')).toBeVisible();
}

/** Opens a section of the account page, such as My Orders. */
export async function openAccount(page: Page, section: string) {
  await page.goto('/account');
  await page.getByTestId('menu-item-label').getByText(section).filter({ visible: true }).click();
}
