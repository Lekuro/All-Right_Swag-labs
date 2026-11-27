# CLAUDE.md: instructions for the AI agent

Test-automation project: UI tests for saucedemo.com and API tests for restful-booker, on Playwright Test + TypeScript.

All coding rules are in @TESTING_GUIDELINES.md. Follow them for every change.

## How to work

- **Look before you write.** Before you add or change a UI test, open the page with the Playwright MCP server
  (`.mcp.json`) and read the real `data-test` attributes and texts. Before an API test, call the endpoint
  and record the actual status code and body. Never write locators, messages or status codes from memory.
- Ask the human before you change what a test asserts. If the app disagrees with the expected result, that's a
  bug report, not a test fix.

## Before you say "done"

1. `npm run typecheck`. Playwright does not typecheck when it runs tests.
2. `npm test`: everything passes, and known bugs show as skipped.
3. `npm run test:bugs`: every `@known-bug` test fails with the assertion from its bug report.
4. README coverage and bug sections are up to date.

## Commands

| Command | What it does |
|---|---|
| `npm test` | all projects |
| `npm run test:ui` / `npm run test:api` | one project |
| `npm run test:bugs` | run the `@known-bug` tests (they are skipped by default) |
| `npm run report` | open the last HTML report |
| `npm run generate -- <case.md>` | test-case text → Playwright spec (needs `ANTHROPIC_API_KEY`) |
