import { test, expect } from '../../src/fixtures';
import { PASSWORD, USERS } from '../../src/data/users';

test.describe('Login', () => {
  test('standard_user logs in and lands on the product catalog', async ({ page, loginPage, inventoryPage }) => {
    await loginPage.open();
    await loginPage.login(USERS.standard, PASSWORD);

    await expect(page).toHaveURL(/\/inventory\.html$/);
    await expect(inventoryPage.title).toHaveText('Products');
    await expect(inventoryPage.items).toHaveCount(6);
  });

  test('logout returns to login page and protects the catalog again', async ({ page, loggedIn, loginPage }) => {
    await page.getByRole('button', { name: 'Open Menu' }).click();
    await page.getByTestId('logout-sidebar-link').click();
    await expect(loginPage.loginButton).toBeVisible();

    await loggedIn.open();
    await expect(page).toHaveURL(/saucedemo\.com\/$/);
    await expect(loginPage.error).toHaveText(
      "Epic sadface: You can only access '/inventory.html' when you are logged in.",
    );
  });
});

test.describe('Login — negative', () => {
  test('locked_out_user is rejected with a clear message', async ({ page, loginPage }) => {
    await loginPage.open();
    await loginPage.login(USERS.lockedOut, PASSWORD);

    await expect(loginPage.error).toHaveText('Epic sadface: Sorry, this user has been locked out.');
    await expect(page).not.toHaveURL(/inventory/);
  });

  const invalid = [
    { title: 'empty username', user: '', pass: PASSWORD, message: 'Epic sadface: Username is required' },
    { title: 'empty password', user: USERS.standard, pass: '', message: 'Epic sadface: Password is required' },
    {
      title: 'wrong password',
      user: USERS.standard,
      pass: 'wrong_sauce',
      message: 'Epic sadface: Username and password do not match any user in this service',
    },
  ];

  for (const c of invalid) {
    test(`shows validation error for ${c.title}`, async ({ page, loginPage }) => {
      await loginPage.open();
      await loginPage.login(c.user, c.pass);

      await expect(loginPage.error).toHaveText(c.message);
      await expect(page).not.toHaveURL(/inventory/);
    });
  }
});
