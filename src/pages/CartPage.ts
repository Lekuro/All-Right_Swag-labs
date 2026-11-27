import { type Locator, type Page } from '@playwright/test';
import { productSlug } from './InventoryPage';

export class CartPage {
  readonly items: Locator;
  readonly itemNames: Locator;
  readonly checkoutButton: Locator;
  readonly continueShoppingButton: Locator;

  constructor(private readonly page: Page) {
    this.items = page.getByTestId('inventory-item');
    this.itemNames = page.getByTestId('inventory-item-name');
    this.checkoutButton = page.getByTestId('checkout');
    this.continueShoppingButton = page.getByTestId('continue-shopping');
  }

  async open() {
    await this.page.goto('/cart.html');
  }

  async remove(productName: string) {
    await this.page.getByTestId(`remove-${productSlug(productName)}`).click();
  }

  async checkout() {
    await this.checkoutButton.click();
  }
}
