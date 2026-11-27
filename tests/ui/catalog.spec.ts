import { test, expect } from '../../src/fixtures';
import { PRODUCTS } from '../../src/data/users';

const catalog = Object.values(PRODUCTS);

test.describe('Catalog', () => {
  test('shows all 6 products with expected names and prices, sorted A→Z by default', async ({ loggedIn }) => {
    await expect(loggedIn.sortSelect).toHaveValue('az');

    const expectedNames = catalog.map((p) => p.name).sort((a, b) => a.localeCompare(b));
    expect(await loggedIn.names()).toEqual(expectedNames);

    const byName = new Map<string, number>(catalog.map((p) => [p.name, p.price]));
    const names = await loggedIn.names();
    const prices = await loggedIn.prices();
    names.forEach((name, i) => expect.soft(prices[i], `price of ${name}`).toBe(byName.get(name)));
  });

  test('product details page matches the catalog card', async ({ page, loggedIn }) => {
    const { name, price } = PRODUCTS.fleeceJacket;
    await page.getByTestId('inventory-item-name').filter({ hasText: name }).click();

    await expect(page).toHaveURL(/inventory-item\.html\?id=\d+/);
    await expect(page.getByTestId('inventory-item-name')).toHaveText(name);
    await expect(page.getByTestId('inventory-item-price')).toHaveText(`$${price}`);

    await page.getByTestId('back-to-products').click();
    await expect(loggedIn.items).toHaveCount(6);
  });
});

test.describe('Sorting', () => {
  test('Name (Z to A) reverses alphabetical order', async ({ loggedIn }) => {
    await loggedIn.sortBy('za');

    const names = await loggedIn.names();
    expect(names).toEqual([...names].sort((a, b) => b.localeCompare(a)));
    await expect(loggedIn.activeSortOption).toHaveText('Name (Z to A)');
  });

  for (const { option, label, compare } of [
    { option: 'lohi' as const, label: 'Price (low to high)', compare: (a: number, b: number) => a - b },
    { option: 'hilo' as const, label: 'Price (high to low)', compare: (a: number, b: number) => b - a },
  ]) {
    test(`${label} orders products by price`, async ({ loggedIn }) => {
      await loggedIn.sortBy(option);

      const prices = await loggedIn.prices();
      expect(prices).toEqual([...prices].sort(compare));
      expect(prices).toHaveLength(6);
    });
  }
});
