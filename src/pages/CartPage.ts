import { type Locator, type Page } from '@playwright/test';
import { ROUTES } from '../data/saucedemo';
import { BasePage } from './BasePage';

export class CartPage extends BasePage {
  readonly checkoutButton: Locator;
  readonly continueShoppingButton: Locator;

  constructor(page: Page) {
    super(page, ROUTES.cart);
    this.checkoutButton = page.getByTestId('checkout');
    this.continueShoppingButton = page.getByTestId('continue-shopping');
  }

  async checkout() {
    await this.checkoutButton.click();
  }
}
