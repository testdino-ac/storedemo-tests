import { test, expect } from '@playwright/test';
import { addToCart, newUser, openAccount, signIn } from './helpers';
import orders from './data/orders.json' with { type: 'json' };

test('profile shows the account email', async ({ page }) => {
  await signIn(page, 'lee');
  await page.goto('/account');
  await expect(page.getByTestId('user-profile-email').filter({ visible: true })).toHaveText('lee@example.com');
});

test('an address with a ZIP+4 code is saved', async ({ page, request }) => {
  await signIn(page, await newUser(request));
  await openAccount(page, 'Addresses');
  await page.getByTestId('add-new-address-button').click();
  await page.getByTestId('first-name-input').fill('Lee');
  await page.getByTestId('email-input').fill('lee@example.com');
  await page.getByTestId('street-address-input').fill('48 Orchard Road');
  await page.getByTestId('city-input').fill('Portland');
  await page.getByTestId('state-input').fill('Oregon');
  await page.getByTestId('country-input').fill('United States');
  await page.getByTestId('zip-code-input').fill('97201-4416');
  await page.getByTestId('save-address-button').click();
  await expect(page.getByTestId('address-details').filter({ hasText: '48 Orchard Road' }).first()).toBeVisible();
});

test('a new order appears in My Orders', async ({ page, request }) => {
  await signIn(page, await newUser(request));
  await addToCart(page, 'epson-ef-100-smart-portable-projector');
  await page.goto('/checkout');
  await page.getByTestId('checkout-cod-button').click();
  await page.getByTestId('checkout-place-order-button').click();
  await expect(page.getByText('Thank You, Mia!')).toBeVisible();
  await openAccount(page, 'My Orders');
  await expect(page.getByTestId('my-orders-product-name').first()).toHaveText(/Epson EF-100/);
});

test('a new customer sees no orders yet', async ({ page, request }) => {
  await signIn(page, await newUser(request));
  await openAccount(page, 'My Orders');
  await expect(page.getByTestId('no-orders-found-title').filter({ visible: true })).toBeVisible();
});

test('My Orders counts every imported order', async ({ page, request }) => {
  const name = await newUser(request);
  await signIn(page, name);
  const { user } = await (await request.post('/api/login', { data: { email: `${name}@example.com`, password: 'demo-store-1' } })).json();
  for (const order of orders)
    await request.post('/api/createOrder', { data: order, headers: { authorization: `Bearer ${user.token}` } });
  await openAccount(page, 'My Orders');
  await expect(page.getByTestId('my-orders-count')).toContainText(`of ${orders.length} orders`);
});
