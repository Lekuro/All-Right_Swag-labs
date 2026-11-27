import { type Locator, type Page } from '@playwright/test';
import { BUTTONS } from '../data/saucedemo';
import { parseMoney } from '../utils/money';

/** List of product cards. Same markup on the inventory, cart and checkout overview pages. */
export class ItemList {
  readonly items: Locator;
  readonly names: Locator;
  readonly prices: Locator;

  constructor(private readonly page: Page) {
    this.items = page.getByTestId('inventory-item');
    this.names = page.getByTestId('inventory-item-name');
    this.prices = page.getByTestId('inventory-item-price');
  }

  item(name: string): Locator {
    return this.items.filter({ has: this.page.getByText(name, { exact: true }) });
  }

  addButton(name: string): Locator {
    return this.item(name).getByRole('button', { name: BUTTONS.addToCart });
  }

  removeButton(name: string): Locator {
    return this.item(name).getByRole('button', { name: BUTTONS.remove });
  }

  async add(...names: string[]) {
    for (const name of names) await this.addButton(name).click();
  }

  async remove(...names: string[]) {
    for (const name of names) await this.removeButton(name).click();
  }

  async open(name: string) {
    await this.names.getByText(name, { exact: true }).click();
  }

  async nameTexts(): Promise<string[]> {
    return this.names.allInnerTexts();
  }

  async priceValues(): Promise<number[]> {
    return (await this.prices.allInnerTexts()).map(parseMoney);
  }
}
