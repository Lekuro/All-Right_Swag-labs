import { type Locator, type Page } from '@playwright/test';
import { ROUTES, type SortOption } from '../data/saucedemo';
import { BasePage } from './BasePage';

export class InventoryPage extends BasePage {
  readonly title: Locator;
  readonly sortSelect: Locator;
  readonly activeSortOption: Locator;

  constructor(page: Page) {
    super(page, ROUTES.inventory);
    this.title = page.getByTestId('title');
    this.sortSelect = page.getByTestId('product-sort-container');
    this.activeSortOption = page.getByTestId('active-option');
  }

  async sortBy(option: SortOption) {
    await this.sortSelect.selectOption(option.value);
  }
}
