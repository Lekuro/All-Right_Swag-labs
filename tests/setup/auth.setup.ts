import { test as setup } from '../../src/fixtures/ui';
import { AUTH_STATE_PATH, env } from '../../src/config';

setup('log in as the standard user and save the session', async ({ page, loginPage, inventoryPage }) => {
  await loginPage.open();
  await loginPage.login(env.sauce.standardUser, env.sauce.password);
  await inventoryPage.expectOpened();
  await page.context().storageState({ path: AUTH_STATE_PATH });
});
