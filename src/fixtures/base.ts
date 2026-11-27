import { test as base } from '@playwright/test';
import { env } from '../config';

export const KNOWN_BUG_TAG = '@known-bug';

/**
 * Details for a test that documents an open product bug:
 *   test('checkout rejects blank fields', knownBug('BUG-UI-01', 'blank fields pass validation'), async () => { ... })
 * The test asserts the CORRECT behaviour. It is reported as skipped (never as passed) until
 * RUN_KNOWN_BUGS=1 is set; then it runs and fails with the real assertion error.
 */
export const knownBug = (id: string, summary: string) => ({
  tag: KNOWN_BUG_TAG,
  annotation: { type: 'issue', description: `${id}: ${summary}` },
});

export const test = base.extend<{ knownBugGate: void }>({
  knownBugGate: [
    async ({}, use, testInfo) => {
      testInfo.fixme(
        testInfo.tags.includes(KNOWN_BUG_TAG) && !env.runKnownBugs,
        'Open product bug (see the issue annotation). Run with RUN_KNOWN_BUGS=1 to execute.',
      );
      await use();
    },
    { auto: true },
  ],
});

export { expect } from '@playwright/test';
