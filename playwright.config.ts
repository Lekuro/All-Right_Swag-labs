import { defineConfig, devices } from '@playwright/test';
import { AUTH_STATE_PATH, env } from './src/config';

const isCI = !!process.env.CI;

const browser = {
  ...devices['Desktop Chrome'],
  baseURL: env.uiBaseUrl,
  testIdAttribute: 'data-test',
};

const loggedInBrowser = { ...browser, storageState: AUTH_STATE_PATH };

export default defineConfig({
  fullyParallel: true,
  forbidOnly: isCI,
  // Both targets are public demo services: one retry in CI absorbs network blips,
  // and a retried pass is still reported as "flaky", so real failures stay visible.
  retries: isCI ? 1 : 0,
  workers: isCI ? 2 : undefined,
  // CI: each job writes a blob report; the "report" job merges them into one HTML report for GitHub Pages.
  reporter: isCI
    ? [['list'], ['github'], ['blob']]
    : [['list'], ['html', { open: 'never' }]],
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    { name: 'setup', testDir: './tests/setup', testMatch: /.*\.setup\.ts/, use: browser },
    { name: 'ui', testDir: './tests/ui', dependencies: ['setup'], use: loggedInBrowser },
    {
      name: 'api',
      testDir: './tests/api',
      use: { baseURL: env.apiBaseUrl, extraHTTPHeaders: { Accept: 'application/json' } },
    },
    { name: 'generated', testDir: './generator/output', dependencies: ['setup'], use: loggedInBrowser },
  ],
});
