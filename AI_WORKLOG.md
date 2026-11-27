# AI_WORKLOG

How this project was built together with an AI agent.

- **Agent:** Claude Code (VS Code extension), model Claude Opus 5.5.
- **Agent tools:** the Playwright MCP server (`@playwright/mcp`, configured in [.mcp.json](.mcp.json)) to drive a real
  browser, read the DOM and call the API from its docs page, plus a shell (npm, tsc, playwright).
- **Agent instructions:** [CLAUDE.md](CLAUDE.md), which imports [TESTING_GUIDELINES.md](TESTING_GUIDELINES.md).
  The test generator uses the same guidelines file, so handwritten and generated tests follow one set of rules.

## How the work went

1. **Exploring with MCP.** The agent walked through the whole UI flow in a live browser: login (including
   `locked_out_user`), catalog, sorting, cart, all three checkout steps. On each page it listed the `data-test`
   attributes with `browser_evaluate`. For the API it read `/apidoc` and called every endpoint with `fetch` from the docs
   page (same origin, so no CORS issues), recording the real status codes.
2. **Looking for bugs while exploring.** It tried boundary inputs on purpose: whitespace-only fields, an empty cart,
   a wrong password, an incomplete body, checkout before checkin, a negative price, a string price, a repeated DELETE.
   All bugs in the README come from this step.
3. **First version:** config, page objects, positive tests, negative tests, then bug tests, CI and docs.
4. **Review round (human feedback, see prompt 3 below):** rewrote the project to follow the guidelines. Known bugs are
   now skipped instead of "passed", credentials moved to `.env`, dates are relative to today, there are no raw selectors
   in specs, no magic values, `storageState` login, API fixtures with automatic cleanup, docs in English, and the
   generator enforces the same rules.

## Key prompts

1. > please set up mcp server for playwright

   The agent created `.mcp.json` with `cmd /c npx -y @playwright/mcp@latest`. The `cmd /c` wrapper is needed because
   `npx` is a `.cmd` script on Windows. It checked that the package starts and that Chrome is installed.

2. > (the full assignment text) … please create the project from these requirements, use Playwright MCP to open the
   > browser and the API, and put all the required packages into package.json

   The main prompt. Everything else in the first version the agent did on its own, following CLAUDE.md.

3. > please make sure all files are in English · make bugs failed, do not put them in passed; better mark them as
   > skipped · follow best practices in test automation · no raw selectors · no hard-coded dates · don't repeat
   > yourself · no magic numbers, no magic strings · use credentials in .env · keep everything simple, less code, easy to
   > maintain · use Playwright best practices · use all these rules in the generator for creating new tests

   The review round. The agent turned these rules into [TESTING_GUIDELINES.md](TESTING_GUIDELINES.md) and refactored
   the whole project against it. The generator now sends that file to the model and checks the rules mechanically.

## Where the agent made mistakes and how they were caught

| # | Mistake | How it was caught | Fix |
|---|---|---|---|
| 1 | **Known bugs reported as passed.** The first version used `test.fail()`. A test for an open bug failed, Playwright counted that as expected, and the run said "27 passed". Anyone reading the report saw green where the product was broken. | **Human review** (prompt 3): "do not put them in passed if test failed, better mark them as skipped". | `knownBug()` adds a `@known-bug` tag and an issue annotation. An auto fixture marks those tests `fixme` (shown as skipped). `npm run test:bugs` runs them, and all 5 fail with the expected assertion (`Expected: 401 / Received: 200`, `Expected: 400 / Received: 500`, …). |
| 2 | **Hard-coded test data that would rot.** Booking dates were literals (`'2027-03-01'`), credentials sat in the code, and expected values were magic numbers (`toHaveCount(6)`, `'3'` in the badge). The tests passed, so the agent didn't see a problem. Dates like these quietly become "past" one day. | **Human review** (prompt 3). | `stayDates()` relative to today; `env` from `.env` with a clear error when a variable is missing; expected values derived from data (`CATALOG.length`, `String(added.length)`, `sum(prices)`). |
| 3 | **Invented API.** In `catalog.spec.ts` the agent called `loggedIn.page_activeOption()`, a method that never existed on the page object. | The agent re-read its own file before running it. | Added a real `activeSortOption` locator (`data-test="active-option"`, found via MCP). |
| 4 | **Green tests with broken types.** `new Map(catalog.map(...))` on `as const` data inferred a narrow key type, so `map.get(name: string)` didn't compile. The tests still passed, because Playwright strips types without checking them. | Running `tsc` separately after a green run. The same session also hit `moduleResolution: node`, which was removed in TypeScript 7 (`TS5108`). | Explicit types; `npm run typecheck` is a separate CI step; the generator runs `tsc` as one of its gates. |
| 5 | **Setup project that never ran.** After the move to `storageState`, 12 UI tests failed with `ENOENT … standard-user.json`. The setup file is called `auth.setup.ts`, but Playwright's default `testMatch` only picks up `*.spec.ts` / `*.test.ts`, so the login step was silently skipped. | The first test run after the refactor. | `testMatch: /.*\.setup\.ts/` on the `setup` project. |

**What kept the agent from making more of these:** every error text (`Epic sadface: …`), `data-test` attribute and API
status code was checked in a live browser through MCP first. From memory, the agent would have written
"DELETE → 200/204" and "wrong credentials → 401", while the real API returns 201 and 200.
