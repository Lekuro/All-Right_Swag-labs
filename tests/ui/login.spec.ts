import { test, expect } from '../../src/fixtures/ui';
import { env, NO_AUTH } from '../../src/config';
import { CATALOG, MESSAGES, PAGE_TITLES, ROUTES, WRONG_PASSWORD } from '../../src/data/saucedemo';

test.describe('Login', () => {
  test.use({ storageState: NO_AUTH });

  test.beforeEach(async ({ loginPage }) => {
    await loginPage.open();
  });

  test('standard user logs in and sees the product catalog', async ({ loginPage, inventoryPage }) => {
    await loginPage.login(env.sauce.standardUser, env.sauce.password);

    await inventoryPage.expectOpened();
    await expect(inventoryPage.title).toHaveText(PAGE_TITLES.inventory);
    await expect(inventoryPage.itemList.items).toHaveCount(CATALOG.length);
  });

  test('locked-out user is rejected', async ({ loginPage }) => {
    await loginPage.login(env.sauce.lockedOutUser, env.sauce.password);

    await expect(loginPage.error).toHaveText(MESSAGES.lockedOut);
    await loginPage.expectOpened();
  });

  const invalidLogins = [
    { title: 'empty username', username: '', password: env.sauce.password, error: MESSAGES.usernameRequired },
    { title: 'empty password', username: env.sauce.standardUser, password: '', error: MESSAGES.passwordRequired },
    { title: 'wrong password', username: env.sauce.standardUser, password: WRONG_PASSWORD, error: MESSAGES.invalidCredentials },
  ];

  for (const { title, username, password, error } of invalidLogins) {
    test(`shows an error for ${title}`, async ({ loginPage }) => {
      await loginPage.login(username, password);

      await expect(loginPage.error).toHaveText(error);
      await loginPage.expectOpened();
    });
  }

  test('catalog is not reachable without a session', async ({ loginPage, inventoryPage }) => {
    await inventoryPage.open();

    await loginPage.expectOpened();
    await expect(loginPage.error).toHaveText(MESSAGES.loginRequired(ROUTES.inventory));
  });
});

test.describe('Logout', () => {
  test('logout ends the session', async ({ loginPage, inventoryPage }) => {
    await inventoryPage.open();
    await inventoryPage.header.logout();
    await loginPage.expectOpened();

    await inventoryPage.open();
    await expect(loginPage.error).toHaveText(MESSAGES.loginRequired(ROUTES.inventory));
  });
});
