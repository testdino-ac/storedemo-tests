import { expect, type APIRequestContext, type Page } from '@playwright/test';

/** Signs in with one of the test accounts from the README. */
export async function signIn(page: Page, name: string) {
  await page.goto('/login');
  await page.getByTestId('login-email-input').fill(`${name}@example.com`);
  await page.getByTestId('login-password-input').fill('demo-store-1');
  await page.getByTestId('login-submit-button').click();
  await expect(page.getByTestId('login-title'), 'still on the sign in page').toBeHidden();
}

/** Creates a customer that no other test uses and returns the name to sign in with. */
export async function newUser(request: APIRequestContext) {
  const name = `mia-${crypto.randomUUID()}`;
  const email = `${name}@example.com`;
  const { user } = await (await request.post('/api/register', {
    data: { firstname: 'Mia', lastname: 'Chen', email, password: 'demo-store-1', verified: true },
  })).json();
  await request.post('/api/address', {
    headers: { authorization: `Bearer ${user.token}` },
    data: { address: { firstname: 'Mia', email, street: '12 Harbor Street', city: 'Portland', state: 'Oregon', zipCode: '97201', country: 'United States' } },
  });
  return name;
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
