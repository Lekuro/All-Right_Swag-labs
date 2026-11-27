# All-Right Swag Labs: UI + API tests

[![Tests](https://github.com/Lekuro/All-Right_Swag-labs/actions/workflows/tests.yml/badge.svg)](https://github.com/Lekuro/All-Right_Swag-labs/actions/workflows/tests.yml)

Test-automation assignment on **Playwright + TypeScript**, written together with an AI agent (Claude Code + Playwright MCP).

- **UI:** https://www.saucedemo.com (`standard_user`)
- **API:** https://restful-booker.herokuapp.com
- **CI:** GitHub Actions runs on every push; the HTML report is uploaded as an artifact
- **Rules:** [TESTING_GUIDELINES.md](TESTING_GUIDELINES.md). Agent instructions: [CLAUDE.md](CLAUDE.md). AI log: [AI_WORKLOG.md](AI_WORKLOG.md)

## Reports

- **HTML report (GitHub Pages):** https://lekuro.github.io/All-Right_Swag-labs/ (the latest run on `main`, UI + API in one report)
- **CI runs:** [GitHub Actions](https://github.com/Lekuro/All-Right_Swag-labs/actions/workflows/tests.yml). Each run page has a results summary, and the report is also attached as the `playwright-report` artifact.

## How to run

Requires Node.js 20+.

```bash
npm ci
npx playwright install chromium
cp .env.example .env          # then fill in the credentials (public demo values, see below)

npm test                      # everything
npm run test:ui               # UI only (logs in once via the setup project)
npm run test:api              # API only
npm run test:bugs             # run the known-bug tests (skipped by default); they are expected to fail
npm run typecheck             # Playwright does not typecheck on its own
npm run report                # open the last HTML report
```

**Credentials** are read from `.env` (git-ignored) through [src/config.ts](src/config.ts). Startup fails with a clear
message if a variable is missing. Both services publish their demo credentials: the saucedemo login page lists the
users and the password, and the restful-booker docs list the admin login.

**Known bugs show as skipped, not passed.** A test for an open product bug asserts the *correct* behaviour and is
tagged `@known-bug` via `knownBug('BUG-…', '…')`. By default it is reported as **skipped**, with the bug id in the
report annotation. `npm run test:bugs` (`RUN_KNOWN_BUGS=1`) runs these tests; each one fails with the assertion from its
bug report below. When a bug is fixed, its test starts passing under `test:bugs`, and then you remove the marker.

**CI** ([.github/workflows/tests.yml](.github/workflows/tests.yml)) runs on `push`, `pull_request` and manually.
Two parallel jobs (`ui`, `api`) each run typecheck and then the tests. Credentials come from repository secrets with the
same names as in `.env.example`: `SAUCE_STANDARD_USER`, `SAUCE_LOCKED_OUT_USER`, `SAUCE_PASSWORD`, `BOOKER_USERNAME`,
`BOOKER_PASSWORD`. A third job merges both results into one HTML report (with traces, screenshots and videos of
failures), adds JUnit XML, writes a pass/fail/skipped summary on the run page and uploads everything as the
`playwright-report` artifact. On `main`, a fourth job publishes that report to GitHub Pages. Failed tests are also
marked inline on the run page and in pull requests (`github` reporter).

One-time setup for Pages: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

## Project layout

```
src/
  config.ts       env variables (.env) and auth-state paths
  data/           saucedemo.ts / booker.ts: routes, messages, products, endpoints, status codes, data builders
  components/     Header, ItemList: shared parts of several pages
  pages/          page objects: BasePage, Login, Inventory, Product, Cart, Checkout (3 steps)
  api/            BookingClient
  fixtures/       base (known-bug gate), ui (page objects), api (client, token, booking, cleanup)
  utils/          dates (relative to today), money
tests/
  setup/          logs in once and saves storageState
  ui/             login, catalog + sorting, cart + checkout
  api/            booking lifecycle, negative cases
generator/        bonus: test-case text → Playwright spec
```

## Test coverage

### UI: 19 tests (+1 login setup)

| Area | Test | Type |
|---|---|---|
| Login | standard user logs in and sees the catalog | positive |
| Login | locked-out user is rejected | negative |
| Login | empty username / empty password / wrong password (3 tests) | negative |
| Login | catalog is not reachable without a session | negative |
| Logout | logout ends the session | positive |
| Catalog | every product with its price, sorted by name by default | positive |
| Catalog | product page matches the catalog card | positive |
| Sorting | Name (Z to A), Price (low to high), Price (high to low) (3 tests) | positive |
| Cart | add/remove updates the badge, buttons and cart contents | positive |
| Cart | cart survives a page reload | positive |
| Checkout | full order: totals (subtotal, 8% tax, total), confirmation, cart emptied | positive |
| Checkout | First Name / Last Name / Postal Code required (3 tests) | negative |
| Checkout | fields that contain only spaces (BUG-UI-01) | boundary, known bug |
| Checkout | order with an empty cart (BUG-UI-02) | boundary, known bug |

### API: 8 tests

| Test | Type |
|---|---|
| **Lifecycle:** auth → create → read + find by name → update every field → delete → 404 and gone from search | positive |
| update + delete without a token → 403, booking unchanged | negative |
| update + delete with an invalid token → 403, booking unchanged | negative |
| wrong credentials → no token, `reason: Bad credentials` | negative |
| non-existent booking → 404 | negative |
| wrong credentials → 401 (BUG-API-01) | known bug |
| missing required fields → 400 (BUG-API-02) | known bug |
| checkout before checkin → 400 (BUG-API-03) | known bug |

Every API test gets its own booking with a unique name, and the `cleanup` fixture deletes it even if the test fails.
Dates are always relative to today, so the test data never expires.

### Deliberately not covered

- **Other saucedemo users** (`problem_user`, `performance_glitch_user`, `error_user`, `visual_user`). The task is
  limited to `standard_user`; each of those users is broken on purpose and needs its own suite.
- **"Dynamic Catalog" and "Generate PDF order"** (new on the site, not in the task), the About link, social links.
- **Visual regression, accessibility, performance.** Different kinds of testing; they don't fit in 4 hours.
- **Cross-browser.** Chromium only, to keep CI fast. Firefox/WebKit are one line each in `projects`.
- **API:** PATCH, Basic auth (checked manually, it works), XML/urlencoded payloads, date filters on `GET /booking`, load.

## Bugs found

All bugs were found while exploring with the Playwright MCP browser and were reproduced manually. 🤖 = has an automated test.

### BUG-UI-01 🤖 Checkout accepts customer info that contains only spaces

- **Severity:** Medium. An order is placed with no name or address.
- **Steps:**
  1. Log in as `standard_user`, add any product, open the cart, click Checkout.
  2. Type three spaces into First Name, Last Name and Zip/Postal Code.
  3. Click Continue.
- **Expected:** validation error "Error: First Name is required"; the user stays on `checkout-step-one.html`.
- **Actual:** the form is accepted, `checkout-step-two.html` opens and the order can be finished.

### BUG-UI-02 🤖 An order can be placed with an empty cart

- **Severity:** Medium.
- **Steps:**
  1. Log in as `standard_user` and open `/cart.html` without adding anything.
  2. Click Checkout, fill in any valid name and zip, click Continue, then Finish.
- **Expected:** Checkout is disabled or an "empty cart" error is shown, and no order is created.
- **Actual:** "Thank you for your order!" is shown for an order with 0 items worth $0.00.

### BUG-UI-03 401 errors in the console from an unconfigured Backtrace integration

- **Severity:** Low. Users don't see it, but error reporting is broken and the console is noisy.
- **Steps:** open DevTools → Console, log in, go to checkout.
- **Expected:** no errors in the console.
- **Actual:** `Failed to load resource: 401 (Unauthorized) @ https://events.backtrace.io/api/unique-events/submit?universe=UNIVERSE&token=TOKEN`
  (and `summed-events`). The config still contains the `UNIVERSE` and `TOKEN` placeholders.

### BUG-API-01 🤖 `POST /auth` with wrong credentials returns 200 OK

- **Severity:** Medium. Clients that check the status code treat a failed login as a success.
- **Steps:** `POST /auth` with the valid username and a wrong password.
- **Expected:** `401 Unauthorized`.
- **Actual:** `200 OK` with body `{"reason":"Bad credentials"}`.

### BUG-API-02 🤖 Incomplete `POST /booking` body returns 500 instead of 400

- **Severity:** Medium. Input is not validated, so a client error looks like a server crash.
- **Steps:** `POST /booking` with only `{"firstname":"QA"}`.
- **Expected:** `400 Bad Request` listing the missing fields.
- **Actual:** `500 Internal Server Error`.

### BUG-API-03 🤖 A booking with checkout before checkin is accepted

- **Severity:** High for a booking system.
- **Steps:** `POST /booking` with valid fields but `checkout` earlier than `checkin`.
- **Expected:** `400 Bad Request`.
- **Actual:** `200 OK`, and the booking is created.

### BUG-API-04 `DELETE /booking/:id` returns 201 Created; a repeated DELETE returns 405

- **Severity:** Low (HTTP semantics).
- **Steps:** create a booking, `DELETE` it with a valid token, then send the same `DELETE` again.
- **Expected:** `200 OK` or `204 No Content` for the first request, `404 Not Found` for the second.
- **Actual:** `201 Created`, then `405 Method Not Allowed`.
- **Note:** the lifecycle test accepts any 2xx on purpose, so it checks that the booking is deleted, not which code comes back.

### BUG-API-05 `totalprice` is not validated

- **Severity:** Medium.
- **Steps:** `POST /booking` with `"totalprice": -500`, then with `"totalprice": "abc"`.
- **Expected:** `400 Bad Request` for both.
- **Actual:** `200 OK` for both. `-500` is stored as is, and `"abc"` is silently stored as `null`.

### BUG-API-06 Mistakes in the `/apidoc` documentation

- **Severity:** Low.
- **Actual:**
  - *PartialUpdateBooking* (PATCH): the example uses `curl -X PUT`;
  - *DeleteBooking* and *HealthCheck*: the heading says "Success 200" but the example shows `HTTP/1.1 201 Created`;
  - the Authorization header description starts with a truncated `YWRtaW46cGFzc3dvcmQxMjM=] Basic…`.
- **Expected:** the examples and descriptions match the real API.

## Bonus: test-case text → Playwright test

[generator/generate.ts](generator/generate.ts) takes a plain-text test case (steps + expected result) and writes
`generator/output/<name>.spec.ts`, then checks it.

```bash
# put ANTHROPIC_API_KEY=... into .env
npm run generate -- generator/examples/01-sort-price-high-low.md
npm run test:generated
```

**How it works**

1. The model (Claude Opus 5.5 via the Anthropic API) receives the test case, **[TESTING_GUIDELINES.md](TESTING_GUIDELINES.md)**
   and the full `src/` folder. Generated tests follow the same rules as handwritten ones and reuse the existing page
   objects, constants and fixtures.
2. Every draft goes through three gates:
   - a **rule check**: no raw selectors in the spec, no sleeps, fixtures imported from the right place,
     no hard-coded dates or credentials;
   - **`tsc`**;
   - a **Playwright run**.
3. If a gate fails, its output goes back to the model. If the test itself is wrong, the model fixes it. If the app
   doesn't match the expected result, the model keeps the assertion and marks the test with `knownBug()`, so the
   pipeline never bends a test to fit a bug. Up to 3 rounds.
4. `<name>.log.md` records the input, the first draft, every attempt and the final status
   (`passed`, `known-bug` or `failed`).

**Example inputs:** [generator/examples/](generator/examples/)

| File | Checks | Expected outcome |
|---|---|---|
| `01-sort-price-high-low.md` | sorting by price | passes |
| `02-remove-from-cart.md` | removing from the cart, button states | passes |
| `03-checkout-empty-cart.md` | empty cart (BUG-UI-02) | ends as `known-bug` (skipped) |

> **Status:** the pipeline is written and type-checked, and its rule check was tested against the handwritten specs
> (all clean) and a deliberately bad sample (all 5 rules hit). It has **not been run against the model yet**: there was
> no Anthropic API key on the machine where it was written. After the first run, add for each example what was
> generated (`*.log.md`), whether it passed, and what had to be fixed by hand.
