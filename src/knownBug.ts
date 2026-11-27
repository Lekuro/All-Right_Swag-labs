import { test } from '@playwright/test';

/**
 * Marks the current test as documenting a known product bug.
 * The test asserts the CORRECT behaviour, so today it fails and Playwright counts that as expected.
 * When the bug gets fixed the test "unexpectedly passes" and the run goes red — time to drop the marker.
 *
 * SHOW_BUGS=1 disables the marker so you can see the real failure output (used to confirm a
 * bug test fails for the right reason, not because of a broken locator).
 */
export function knownBug(id: string, summary: string) {
  test.info().annotations.push({ type: 'known-bug', description: `${id}: ${summary}` });
  if (!process.env.SHOW_BUGS) test.fail(true, `${id}: ${summary}`);
}
