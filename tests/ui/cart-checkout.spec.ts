import { test, expect, knownBug } from '../../src/fixtures/ui';
import { BLANK_CUSTOMER, CHECKOUT_FIELDS, CUSTOMER, MESSAGES, PRODUCTS, TAX_RATE } from '../../src/data/saucedemo';
import { roundToCents, sum } from '../../src/utils/money';

const { backpack, bikeLight, onesie } = PRODUCTS;
const badgeText = (count: number) => String(count);

test.describe('Cart', () => {
  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.open();
  });

  test('adding and removing items updates the badge, buttons and cart', async ({ inventoryPage, cartPage }) => {
    const { header, itemList } = inventoryPage;
    const added = [backpack.name, bikeLight.name, onesie.name];
    const kept = [backpack.name, bikeLight.name];

    await itemList.add(...added);
    await expect(header.cartBadge).toHaveText(badgeText(added.length));

    await itemList.remove(onesie.name);
    await expect(header.cartBadge).toHaveText(badgeText(kept.length));
    await expect(itemList.addButton(onesie.name)).toBeVisible();

    await header.openCart();
    await cartPage.expectOpened();
    await expect(cartPage.itemList.names).toHaveText(kept);

    await cartPage.itemList.remove(bikeLight.name);
    await expect(cartPage.itemList.names).toHaveText([backpack.name]);
    await expect(header.cartBadge).toHaveText(badgeText(1));
  });

  test('cart survives a page reload', async ({ page, inventoryPage, cartPage }) => {
    await inventoryPage.itemList.add(backpack.name);
    await page.reload();

    await expect(inventoryPage.header.cartBadge).toHaveText(badgeText(1));
    await cartPage.open();
    await expect(cartPage.itemList.names).toHaveText([backpack.name]);
  });
});

test.describe('Checkout', () => {
  const order = [backpack, bikeLight];

  test('places an order with correct totals and empties the cart', async ({
    inventoryPage,
    cartPage,
    checkoutInfoPage,
    checkoutOverviewPage,
    checkoutCompletePage,
  }) => {
    await inventoryPage.open();
    await inventoryPage.itemList.add(...order.map((p) => p.name));
    await inventoryPage.header.openCart();
    await cartPage.checkout();
    await checkoutInfoPage.submit(CUSTOMER);

    await checkoutOverviewPage.expectOpened();
    await expect(checkoutOverviewPage.itemList.names).toHaveText(order.map((p) => p.name));

    const subtotal = sum(order.map((p) => p.price));
    const tax = roundToCents(subtotal * TAX_RATE);
    expect(await checkoutOverviewPage.totals()).toEqual({ subtotal, tax, total: sum([subtotal, tax]) });

    await checkoutOverviewPage.finish();
    await checkoutCompletePage.expectOpened();
    await expect(checkoutCompletePage.completeHeader).toHaveText(MESSAGES.orderComplete);
    await expect(checkoutCompletePage.header.cartBadge).toBeHidden();
  });

  test(
    'cannot place an order with an empty cart',
    knownBug('BUG-UI-02', 'an order with zero items is placed successfully'),
    async ({ cartPage, checkoutInfoPage, checkoutOverviewPage }) => {
      await cartPage.open();
      await expect(cartPage.itemList.items).toHaveCount(0);

      await cartPage.checkout();
      await checkoutInfoPage.submit(CUSTOMER);

      await expect(checkoutOverviewPage.finishButton).toBeHidden();
    },
  );
});

test.describe('Checkout form validation', () => {
  test.beforeEach(async ({ inventoryPage, cartPage }) => {
    await inventoryPage.open();
    await inventoryPage.itemList.add(backpack.name);
    await inventoryPage.header.openCart();
    await cartPage.checkout();
  });

  for (const [field, label] of Object.entries(CHECKOUT_FIELDS)) {
    test(`requires ${label}`, async ({ checkoutInfoPage }) => {
      await checkoutInfoPage.submit({ ...CUSTOMER, [field]: '' });

      await expect(checkoutInfoPage.error).toHaveText(MESSAGES.fieldRequired(label));
      await checkoutInfoPage.expectOpened();
    });
  }

  test(
    'rejects fields that contain only spaces',
    knownBug('BUG-UI-01', 'whitespace-only customer info passes validation'),
    async ({ checkoutInfoPage }) => {
      await checkoutInfoPage.submit(BLANK_CUSTOMER);

      await expect(checkoutInfoPage.error).toHaveText(MESSAGES.fieldRequired(CHECKOUT_FIELDS.firstName));
      await checkoutInfoPage.expectOpened();
    },
  );
});
