import { config } from 'dotenv';
import path from 'node:path';

config({ quiet: true });

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}. Copy .env.example to .env and fill it in.`);
  return value;
}

export const env = {
  uiBaseUrl: required('UI_BASE_URL'),
  apiBaseUrl: required('API_BASE_URL'),
  sauce: {
    standardUser: required('SAUCE_STANDARD_USER'),
    lockedOutUser: required('SAUCE_LOCKED_OUT_USER'),
    password: required('SAUCE_PASSWORD'),
  },
  booker: {
    username: required('BOOKER_USERNAME'),
    password: required('BOOKER_PASSWORD'),
  },
  runKnownBugs: Boolean(process.env.RUN_KNOWN_BUGS),
};

/** Logged-in browser state written by tests/setup/auth.setup.ts and reused by UI tests. */
export const AUTH_STATE_PATH = path.join(__dirname, '..', 'playwright', '.auth', 'standard-user.json');

/** Use with test.use({ storageState: NO_AUTH }) for tests that must start logged out. */
export const NO_AUTH = { cookies: [], origins: [] };
