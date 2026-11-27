# CLAUDE.md — instructions for the AI agent

Test-automation project: UI tests for https://www.saucedemo.com and API tests for
https://restful-booker.herokuapp.com, Playwright Test + TypeScript.

## Ground rules

- **Look before you write.** Before adding or changing a UI test, open the page with the Playwright MCP
  server (`.mcp.json`) and read the real `data-test` attributes and texts. Before an API test, call the
  endpoint and record the actual status code and body. Never write selectors, error texts or status codes
  from memory.
- **Locators:** `page.getByTestId()` (configured to `data-test`) or `getByRole`. No CSS classes, no XPath,
  no `nth()` unless order is what the test checks.
- **No sleeps.** Web-first assertions only (`await expect(locator).toHaveText(...)`). `waitForTimeout` is banned.
- **Page objects** live in `src/pages/`, test data in `src/data/`, fixtures in `src/fixtures.ts`.
  Tests import `test`/`expect` from `src/fixtures`, not from `@playwright/test` (UI only).
- **Tests are independent.** Each test sets up its own state; API tests create their own booking with a
  unique name (`newBooking()`) and delete it in `afterEach`. The demo API is shared with the world.
- **Known product bugs:** write the test for the CORRECT behaviour and call `knownBug('BUG-XX-NN', '...')`
  as the first line. Add the bug report to README. Confirm the test fails for the right reason with
  `npm run test:bugs` (SHOW_BUGS=1) — read the actual assertion error, not just "failed".
- **Never weaken an assertion to make a test green.** If the app disagrees with the spec, it's a bug report,
  not a test fix. Ask the human if unsure.

## Before you say "done"

1. `npm run typecheck` — Playwright does NOT typecheck when it runs tests; type errors slip through otherwise.
2. `npx playwright test --project=ui --project=api` — all green (expected failures count as green).
3. `npm run test:bugs` — every BUG-* test fails with the assertion described in its bug report.
4. README "Що покрито" / "Знайдені баги" updated if coverage or bugs changed.

## Commands

| Command | What |
|---|---|
| `npm test` | all projects |
| `npm run test:ui` / `npm run test:api` | one project |
| `npm run test:bugs` | known-bug tests without the expected-fail marker |
| `npm run report` | open the last HTML report |
| `npm run generate -- <case.md>` | bonus: test-case text → Playwright spec (needs `ANTHROPIC_API_KEY`) |
