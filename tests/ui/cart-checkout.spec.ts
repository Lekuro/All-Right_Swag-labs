import { test, expect } from '../../src/fixtures';
import { knownBug } from '../../src/knownBug';
import { CheckoutPage } from '../../src/pages/CheckoutPage';
import { CUSTOMER, PRODUCTS } from '../../src/data/users';

const { backpack, bikeLight, onesie } = PRODUCTS;

test.describe('Cart', () => {
  test('add and remove items updates badge, buttons and cart contents', async ({ page, loggedIn, cartPage }) => {
    await loggedIn.addToCart(backpack.name, bikeLight.name, onesie.name);
    await expect(loggedIn.cartBadge).toHaveText('3');
    await expect(loggedIn.removeButton(backpack.name)).toBeVisible();

    await loggedIn.removeButton(onesie.name).click();
    await expect(loggedIn.cartBadge).toHaveText('2');
    await expect(loggedIn.addToCartButton(onesie.name)).toBeVisible();

    await loggedIn.openCart();
    await expect(page).toHaveURL(/\/cart\.html$/);
    await expect(cartPage.itemNames).toHaveText([backpack.name, bikeLight.name]);

    await cartPage.remove(bikeLight.name);
    await expect(cartPage.itemNames).toHaveText([backpack.name]);
    await expect(loggedIn.cartBadge).toHaveText('1');
  });

  test('cart contents survive a page reload', async ({ page, loggedIn, cartPage }) => {
    await loggedIn.addToCart(backpack.name);
    await page.reload();
    await expect(loggedIn.cartBadge).toHaveText('1');

    await cartPage.open();
    await expect(cartPage.itemNames).toHaveText([backpack.name]);
  });
});

test.describe('Checkout', () => {
  test('happy path: two items, correct totals, order confirmation, cart emptied', async ({
    page,
    loggedIn,
    cartPage,
    checkoutPage,
  }) => {
    await loggedIn.addToCart(backpack.name, bikeLight.name);
    await loggedIn.openCart();
    await cartPage.checkout();
    await expect(page).toHaveURL(/checkout-step-one\.html$/);

    await checkoutPage.fillInfo(CUSTOMER);
    await expect(page).toHaveURL(/checkout-step-two\.html$/);
    await expect(checkoutPage.itemNames).toHaveText([backpack.name, bikeLight.name]);

    const subtotal = CheckoutPage.money(await checkoutPage.subtotal.innerText());
    const tax = CheckoutPage.money(await checkoutPage.tax.innerText());
    const total = CheckoutPage.money(await checkoutPage.total.innerText());
    const expectedSubtotal = backpack.price + bikeLight.price;

    expect(subtotal).toBeCloseTo(expectedSubtotal, 2);
    // Swag Labs applies 8% tax, rounded to cents.
    expect(tax).toBeCloseTo(Math.round(expectedSubtotal * 0.08 * 100) / 100, 2);
    expect(total).toBeCloseTo(subtotal + tax, 2);

    await checkoutPage.finish();
    await expect(page).toHaveURL(/checkout-complete\.html$/);
    await expect(checkoutPage.completeHeader).toHaveText('Thank you for your order!');
    await expect(loggedIn.cartBadge).toHaveCount(0);

    await checkoutPage.backHomeButton.click();
    await expect(loggedIn.addToCartButton(backpack.name)).toBeVisible();
  });
});

test.describe('Checkout — negative / boundary', () => {
  const required = [
    { missing: 'First Name', info: { ...CUSTOMER, firstName: '' } },
    { missing: 'Last Name', info: { ...CUSTOMER, lastName: '' } },
    { missing: 'Postal Code', info: { ...CUSTOMER, postalCode: '' } },
  ];

  for (const { missing, info } of required) {
    test(`blocks checkout when ${missing} is empty`, async ({ page, loggedIn, cartPage, checkoutPage }) => {
      await loggedIn.addToCart(backpack.name);
      await loggedIn.openCart();
      await cartPage.checkout();
      await checkoutPage.fillInfo(info);

      await expect(checkoutPage.error).toHaveText(`Error: ${missing} is required`);
      await expect(page).toHaveURL(/checkout-step-one\.html$/);
    });
  }

  // Known bugs: these tests describe the CORRECT behaviour and are expected to fail today.
  // If saucedemo fixes the bug, Playwright reports "expected to fail but passed" — a signal
  // to remove knownBug(). See README → Знайдені баги.
  test('BUG-UI-01: whitespace-only customer info must be rejected', async ({ page, loggedIn, cartPage, checkoutPage }) => {
    knownBug('BUG-UI-01', 'fields containing only spaces pass validation');
    await loggedIn.addToCart(backpack.name);
    await loggedIn.openCart();
    await cartPage.checkout();
    await checkoutPage.fillInfo({ firstName: '   ', lastName: '   ', postalCode: '   ' });

    await expect(page).toHaveURL(/checkout-step-one\.html$/, { timeout: 2_000 });
    await expect(checkoutPage.error).toBeVisible({ timeout: 2_000 });
  });

  test('BUG-UI-02: checkout with an empty cart must not be possible', async ({ page, loggedIn, cartPage, checkoutPage }) => {
    knownBug('BUG-UI-02', 'an order with zero items is placed successfully');
    await cartPage.open();
    await expect(cartPage.items).toHaveCount(0);

    // Correct behaviour: checkout disabled, or the flow stops before an order is placed.
    await cartPage.checkout();
    await checkoutPage.fillInfo(CUSTOMER);
    await checkoutPage.finish();
    await expect(page).not.toHaveURL(/checkout-complete\.html$/, { timeout: 2_000 });
  });
});
