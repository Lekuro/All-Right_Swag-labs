/**
 * Test-case text → runnable Playwright test.
 *
 *   npm run generate -- generator/examples/01-sort-price.md [--attempts 3] [--no-run]
 *
 * Pipeline:
 *   1. Read a plain-text test case (steps + expected result).
 *   2. Send it to Claude together with the project's real page objects / fixtures,
 *      so the model reuses existing locators instead of inventing selectors.
 *   3. Write generator/output/<name>.spec.ts and run it with Playwright.
 *   4. If it fails, send the failure output back and ask for a fix (self-repair loop).
 *   5. Save a run log next to the spec: what was generated, each attempt, final status.
 */
import 'dotenv/config';
import Anthropic from '@anthropic-ai/sdk';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';

const ROOT = resolve(__dirname, '..');
const OUT_DIR = join(ROOT, 'generator', 'output');
const MODEL = process.env.GENERATOR_MODEL ?? 'claude-opus-5-5';

const CONTEXT_FILES = [
  'src/fixtures.ts',
  'src/data/users.ts',
  'src/pages/LoginPage.ts',
  'src/pages/InventoryPage.ts',
  'src/pages/CartPage.ts',
  'src/pages/CheckoutPage.ts',
];

const SYSTEM = `You convert manual test cases for https://www.saucedemo.com into Playwright Test files in TypeScript.

Project conventions (follow them exactly):
- Import from '../../src/fixtures' — it exports \`test\` and \`expect\` with page-object fixtures:
  loginPage, inventoryPage, cartPage, checkoutPage, and \`loggedIn\` (InventoryPage already logged in as standard_user).
  The spec file lives in generator/output/, so the import path is '../../src/fixtures'.
- Test data lives in '../../src/data/users' (USERS, PASSWORD, PRODUCTS, CUSTOMER). Reuse it.
- Prefer page-object methods and locators. If one is missing, use page.getByTestId('<data-test value>')
  (testIdAttribute is configured as data-test) or getByRole. Never use CSS classes or XPath.
- Use web-first assertions (await expect(locator).toHaveText(...)); never waitForTimeout.
- One test.describe named after the test case, one test per case. Put each manual step in test.step('<step text>').
- Every "expected result" line must become at least one assertion.
- If the expected result contradicts what the app really does, still assert the expected result
  — the test is meant to expose the bug.

Output ONLY the file contents inside a single \`\`\`ts code block. No explanations.`;

interface Attempt {
  n: number;
  passed: boolean;
  output: string;
}

function parseArgs() {
  const args = process.argv.slice(2);
  const input = args.find((a) => !a.startsWith('--'));
  if (!input) {
    console.error('Usage: npm run generate -- <test-case.md> [--attempts N] [--no-run]');
    process.exit(2);
  }
  const attemptsIdx = args.indexOf('--attempts');
  return {
    input: resolve(input),
    maxAttempts: attemptsIdx >= 0 ? Number(args[attemptsIdx + 1]) : 3,
    run: !args.includes('--no-run'),
  };
}

function projectContext(): string {
  return CONTEXT_FILES.map((f) => `// ===== ${f} =====\n${readFileSync(join(ROOT, f), 'utf8')}`).join('\n\n');
}

function extractCode(message: Anthropic.Message): string {
  const text = message.content
    .filter((b): b is Anthropic.TextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('\n');
  const match = text.match(/```(?:ts|typescript)?\s*\n([\s\S]*?)```/);
  if (!match) throw new Error(`Model returned no code block:\n${text.slice(0, 500)}`);
  return match[1].trimEnd() + '\n';
}

async function ask(client: Anthropic, messages: Anthropic.MessageParam[]): Promise<Anthropic.Message> {
  const stream = client.messages.stream({
    model: MODEL,
    max_tokens: 16000,
    output_config: { effort: 'medium' },
    system: [{ type: 'text', text: SYSTEM }, { type: 'text', text: `Project source:\n\n${projectContext()}`, cache_control: { type: 'ephemeral' } }],
    messages,
  });
  const message = await stream.finalMessage();
  if (message.stop_reason === 'refusal') throw new Error('Model declined the request');
  if (message.stop_reason === 'max_tokens') throw new Error('Response hit max_tokens before finishing');
  return message;
}

function runSpec(specPath: string): { passed: boolean; output: string } {
  const res = spawnSync('npx', ['playwright', 'test', specPath, '--project=generated', '--reporter=line', '--retries=0'], {
    cwd: ROOT,
    encoding: 'utf8',
    shell: process.platform === 'win32',
  });
  // Strip ANSI colours so the log and the repair prompt stay readable.
  const output = `${res.stdout ?? ''}\n${res.stderr ?? ''}`.replace(/\x1b\[[0-9;]*m/g, '');
  return { passed: res.status === 0, output };
}

async function main() {
  const { input, maxAttempts, run } = parseArgs();
  const testCase = readFileSync(input, 'utf8');
  const name = basename(input).replace(/\.(md|txt)$/i, '');
  if (!existsSync(OUT_DIR)) mkdirSync(OUT_DIR, { recursive: true });
  const specPath = join(OUT_DIR, `${name}.spec.ts`);
  const relSpec = `generator/output/${name}.spec.ts`;

  const client = new Anthropic();
  const messages: Anthropic.MessageParam[] = [{ role: 'user', content: `Test case:\n\n${testCase}` }];
  const attempts: Attempt[] = [];
  let firstDraft = '';

  for (let n = 1; n <= maxAttempts; n++) {
    console.log(`[${name}] attempt ${n}: asking ${MODEL}...`);
    const reply = await ask(client, messages);
    const code = extractCode(reply);
    if (n === 1) firstDraft = code;
    writeFileSync(specPath, code);

    if (!run) {
      console.log(`[${name}] written ${relSpec} (not run)`);
      return;
    }

    const result = runSpec(relSpec);
    attempts.push({ n, ...result });
    console.log(`[${name}] attempt ${n}: ${result.passed ? 'PASSED' : 'FAILED'}`);
    if (result.passed) break;

    messages.push({ role: 'assistant', content: reply.content });
    messages.push({
      role: 'user',
      content:
        `The test failed. Playwright output:\n\n${result.output.slice(-6000)}\n\n` +
        'If the failure is caused by the test itself (wrong locator, wrong import, timing), fix the test. ' +
        'If the application behaves differently from the EXPECTED RESULT in the test case, that is a product bug: ' +
        'keep the assertion and mark the test with test.fail(true, "<one-line bug description>") as its first line. ' +
        'Return the full corrected file.',
    });
  }

  const last = attempts.at(-1);
  const log = [
    `# Generator run: ${name}`,
    '',
    `- model: \`${MODEL}\``,
    `- attempts: ${attempts.length}`,
    `- final status: **${last?.passed ? 'PASSED' : 'FAILED'}**`,
    '',
    '## Input',
    '',
    '```text',
    testCase.trim(),
    '```',
    '',
    '## First draft (attempt 1)',
    '',
    '```ts',
    firstDraft.trim(),
    '```',
    '',
    ...attempts.map((a) =>
      [`## Attempt ${a.n}: ${a.passed ? 'passed' : 'failed'}`, '', '```text', a.output.trim().slice(-3000), '```', ''].join('\n'),
    ),
  ].join('\n');
  writeFileSync(join(OUT_DIR, `${name}.log.md`), log);
  console.log(`[${name}] spec: ${relSpec}\n[${name}] log:  generator/output/${name}.log.md`);
  if (!last?.passed) process.exitCode = 1;
}

main().catch((err) => {
  if (err instanceof Anthropic.AuthenticationError) {
    console.error('No valid Anthropic credentials. Set ANTHROPIC_API_KEY (or run `ant auth login`).');
  } else if (err instanceof Anthropic.RateLimitError) {
    console.error('Rate limited by the Anthropic API — retry later.');
  } else if (err instanceof Anthropic.APIError) {
    console.error(`Anthropic API error ${err.status}: ${err.message}`);
  } else {
    console.error(err);
  }
  process.exit(1);
});
