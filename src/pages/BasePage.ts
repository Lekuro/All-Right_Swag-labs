import { expect, type Page } from '@playwright/test';
import { Header } from '../components/Header';
import { ItemList } from '../components/ItemList';

export abstract class BasePage {
  readonly header: Header;
  readonly itemList: ItemList;

  constructor(
    protected readonly page: Page,
    readonly path: string,
  ) {
    this.header = new Header(page);
    this.itemList = new ItemList(page);
  }

  async open() {
    await this.page.goto(this.path);
  }

  async expectOpened() {
    await expect(this.page).toHaveURL((url) => url.pathname === this.path);
  }
}
