import { test, expect } from '../../src/fixtures/ui';
import { CATALOG, PRODUCTS, SORT_OPTIONS } from '../../src/data/saucedemo';

const byName = (a: string, b: string) => a.localeCompare(b);
const byNumber = (a: number, b: number) => a - b;

test.describe('Catalog', () => {
  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.open();
  });

  test('lists every product with its price, sorted by name by default', async ({ inventoryPage }) => {
    const expected = [...CATALOG].sort((a, b) => byName(a.name, b.name));

    await expect(inventoryPage.sortSelect).toHaveValue(SORT_OPTIONS.nameAsc.value);
    expect(await inventoryPage.itemList.nameTexts()).toEqual(expected.map((p) => p.name));
    expect(await inventoryPage.itemList.priceValues()).toEqual(expected.map((p) => p.price));
  });

  test('product page shows the same name and price as the catalog card', async ({ inventoryPage, productPage }) => {
    const product = PRODUCTS.fleeceJacket;

    await inventoryPage.itemList.open(product.name);

    await productPage.expectOpened();
    await expect(productPage.name).toHaveText(product.name);
    expect(await productPage.itemList.priceValues()).toEqual([product.price]);

    await productPage.backButton.click();
    await inventoryPage.expectOpened();
  });

  const names = CATALOG.map((p) => p.name);
  const prices = CATALOG.map((p) => p.price);
  const sortCases = [
    { option: SORT_OPTIONS.nameDesc, read: 'nameTexts', expected: [...names].sort((a, b) => byName(b, a)) },
    { option: SORT_OPTIONS.priceAsc, read: 'priceValues', expected: [...prices].sort(byNumber) },
    { option: SORT_OPTIONS.priceDesc, read: 'priceValues', expected: [...prices].sort((a, b) => byNumber(b, a)) },
  ] as const;

  for (const { option, read, expected } of sortCases) {
    test(`sorts by ${option.label}`, async ({ inventoryPage }) => {
      await inventoryPage.sortBy(option);

      expect(await inventoryPage.itemList[read]()).toEqual(expected);
      await expect(inventoryPage.activeSortOption).toHaveText(option.label);
    });
  }
});
