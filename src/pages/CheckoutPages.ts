import { type Locator, type Page } from '@playwright/test';
import { ROUTES } from '../data/saucedemo';
import { parseMoney } from '../utils/money';
import { BasePage } from './BasePage';

export interface CustomerInfo {
  firstName: string;
  lastName: string;
  postalCode: string;
}

/** Step 1: customer information form. */
export class CheckoutInfoPage extends BasePage {
  readonly firstName: Locator;
  readonly lastName: Locator;
  readonly postalCode: Locator;
  readonly continueButton: Locator;
  readonly error: Locator;

  constructor(page: Page) {
    super(page, ROUTES.checkoutInfo);
    this.firstName = page.getByTestId('firstName');
    this.lastName = page.getByTestId('lastName');
    this.postalCode = page.getByTestId('postalCode');
    this.continueButton = page.getByTestId('continue');
    this.error = page.getByTestId('error');
  }

  async submit(info: CustomerInfo) {
    await this.firstName.fill(info.firstName);
    await this.lastName.fill(info.lastName);
    await this.postalCode.fill(info.postalCode);
    await this.continueButton.click();
  }
}

/** Step 2: order overview with totals. */
export class CheckoutOverviewPage extends BasePage {
  readonly subtotal: Locator;
  readonly tax: Locator;
  readonly total: Locator;
  readonly finishButton: Locator;

  constructor(page: Page) {
    super(page, ROUTES.checkoutOverview);
    this.subtotal = page.getByTestId('subtotal-label');
    this.tax = page.getByTestId('tax-label');
    this.total = page.getByTestId('total-label');
    this.finishButton = page.getByTestId('finish');
  }

  async totals() {
    const [subtotal, tax, total] = await Promise.all(
      [this.subtotal, this.tax, this.total].map(async (label) => parseMoney(await label.innerText())),
    );
    return { subtotal, tax, total };
  }

  async finish() {
    await this.finishButton.click();
  }
}

/** Step 3: order confirmation. */
export class CheckoutCompletePage extends BasePage {
  readonly completeHeader: Locator;
  readonly backHomeButton: Locator;

  constructor(page: Page) {
    super(page, ROUTES.checkoutComplete);
    this.completeHeader = page.getByTestId('complete-header');
    this.backHomeButton = page.getByTestId('back-to-products');
  }
}
