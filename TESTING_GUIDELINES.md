# Testing guidelines

One set of rules for everyone who writes tests here: people, the coding agent (via CLAUDE.md) and the
test generator (`generator/generate.ts` sends this file to the model).

## 1. Locators: no raw selectors

- Locators live **only** in page objects (`src/pages/`) and components (`src/components/`). Spec files never call
  `page.locator()`, `page.getByTestId()` or `page.getByRole()` directly.
- Inside page objects, prefer `getByRole` / `getByText` (user-facing). Otherwise use `getByTestId` (`data-test` is configured).
  No CSS classes, no XPath, no `nth()` unless order is what's being tested.
- If a spec needs an element that has no locator yet, add it to the page object first.

## 2. No magic strings or numbers

- URLs, UI texts, error messages, sort options and product data come from `src/data/saucedemo.ts`.
  API endpoints, status codes and booking data come from `src/data/booker.ts`.
- Derive expected values from data instead of retyping them: `CATALOG.length`, not `6`.
  Use `sum(order.map(p => p.price))`, not `39.98`.
- A literal is fine only when it *is* the test case and is used once (e.g. the title of a test).

## 3. No hard-coded dates

- Build dates relative to today: `stayDates()` / `isoDateFromToday(days)` from `src/utils/dates.ts`.

## 4. Credentials and environment come from `.env`

- Read them only through `env` from `src/config.ts`. Never write usernames, passwords, tokens or base URLs in code.
- New variables go into `.env.example` (no secret values), `src/config.ts` and the CI workflow `env:` block.

## 5. Playwright best practices

- Import `test` / `expect` from `src/fixtures/ui` (UI) or `src/fixtures/api` (API), never from `@playwright/test`.
- UI tests start **logged in** (storageState from `tests/setup/auth.setup.ts`). Tests that must start logged out
  use `test.use({ storageState: NO_AUTH })`.
- Web-first assertions only: `await expect(locator).toHaveText(...)`. No `waitForTimeout`, no manual sleeps,
  no `expect(await locator.isVisible()).toBe(true)`.
- Check navigation with `await somePage.expectOpened()`.
- Each test is independent and can run in parallel. Shared setup goes into `test.beforeEach` or a fixture, not into
  another test.
- API tests use the `booking` fixture for a ready-made booking, or add created ids to `cleanup`, so the shared
  demo API is never left with test data. The `token` fixture gives an admin token.
- Use `test.step()` for multi-step flows. Use a data table plus a `for` loop for the same check on different inputs.

## 6. Known product bugs

- A test must assert the **correct** behaviour. Never weaken an assertion to make it pass.
- If the app is wrong, pass `knownBug('<ID>', '<one-line summary>')` as the test details and add a bug report to README:
  ```ts
  test('rejects blank fields', knownBug('BUG-UI-01', 'blank fields pass validation'), async ({ ... }) => { ... });
  ```
  The test is reported as **skipped**, never as passed. `npm run test:bugs` runs these tests; each one must fail
  with the assertion described in its bug report.

## 7. Keep it simple

- Don't repeat yourself: if two tests share more than a couple of lines of setup, move them into `beforeEach`,
  a fixture or a page-object method.
- Prefer less code. Don't add abstractions, helpers or options that no test uses yet.
- Name tests by the behaviour they check ("rejects fields that contain only spaces"), not by the steps.
