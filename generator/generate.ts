/**
 * Test-case text → runnable Playwright test that follows TESTING_GUIDELINES.md.
 *
 *   npm run generate -- generator/examples/01-sort-price-high-low.md [--attempts 3]
 *
 * 1. The model gets the test case, TESTING_GUIDELINES.md and all of src/ (page objects, fixtures, data),
 *    so it reuses existing locators and constants instead of inventing them.
 * 2. Every draft goes through three gates: rule check (raw selectors, sleeps, wrong imports) → tsc → Playwright run.
 * 3. A failed gate is sent back to the model with the error output; it fixes the test or, if the app is wrong,
 *    marks the test with knownBug(). Up to --attempts rounds.
 * 4. A log with the input, the first draft and every attempt is saved next to the spec.
 */
import 'dotenv/config';
import Anthropic from '@anthropic-ai/sdk';
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join, relative, resolve } from 'node:path';

const ROOT = resolve(__dirname, '..');
const OUT_DIR = join(ROOT, 'generator', 'output');
const MODEL = process.env.GENERATOR_MODEL ?? 'claude-opus-5-5';
const DEFAULT_ATTEMPTS = 3;
const MAX_TOKENS = 16000;
const MAX_FEEDBACK_CHARS = 6000;
const MAX_LOG_CHARS = 3000;

/** Mechanical checks of TESTING_GUIDELINES.md. Each one is cheap to verify without running anything. */
const RULES: { pattern: RegExp; message: string }[] = [
  { pattern: /page\.(locator|getBy\w+|\$\$?)\(/, message: 'Raw selector in the spec. Use or add a page-object locator.' },
  { pattern: /waitForTimeout|setTimeout/, message: 'Sleeps are not allowed. Use web-first assertions.' },
  { pattern: /from '@playwright\/test'/, message: "Import test/expect from '../../src/fixtures/ui'." },
  { pattern: /\b20\d{2}-\d{2}-\d{2}\b/, message: 'Hard-coded date. Use src/utils/dates.ts.' },
  { pattern: /secret_sauce|standard_user|password123/, message: 'Hard-coded credentials. Use env from src/config.ts.' },
];

type Status = 'passed' | 'known-bug' | 'failed';
interface Attempt { n: number; status: Status; output: string }

const read = (path: string) => readFileSync(join(ROOT, path), 'utf8');

function sourceFiles(dir: string): string[] {
  return readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((entry) => {
    const path = `${dir}/${entry.name}`;
    return entry.isDirectory() ? sourceFiles(path) : path.endsWith('.ts') ? [path] : [];
  });
}

const SYSTEM = [
  'You convert manual test cases for the Swag Labs demo shop into Playwright Test specs in TypeScript.',
  'The spec is saved in generator/output/, so imports start with ../../src/.',
  'Follow these project guidelines exactly:',
  read('TESTING_GUIDELINES.md'),
  'Turn every expected-result line into at least one assertion, and every step into test.step("<step>").',
  'Reply with ONLY the file contents inside one ```ts code block.',
].join('\n\n');

const PROJECT_SOURCE = sourceFiles('src')
  .map((file) => `// ===== ${file} =====\n${read(file)}`)
  .join('\n\n');

function run(command: string, args: string[], env: NodeJS.ProcessEnv = {}) {
  const result = spawnSync(command, args, {
    cwd: ROOT,
    encoding: 'utf8',
    shell: process.platform === 'win32',
    env: { ...process.env, ...env },
  });
  const output = `${result.stdout ?? ''}\n${result.stderr ?? ''}`.replace(/\x1b\[[0-9;]*m/g, '');
  return { ok: result.status === 0, output };
}

function check(specPath: string, code: string): { status: Status; output: string } {
  const violations = RULES.filter((rule) => rule.pattern.test(code)).map((rule) => rule.message);
  if (violations.length) return { status: 'failed', output: `Guideline violations:\n- ${violations.join('\n- ')}` };

  const types = run('npx', ['tsc', '--noEmit']);
  if (!types.ok) return { status: 'failed', output: `TypeScript errors:\n${types.output}` };

  const tests = run('npx', ['playwright', 'test', specPath, '--project=generated', '--reporter=line', '--retries=0']);
  if (!tests.ok) return { status: 'failed', output: tests.output };
  return { status: /\d+ skipped/.test(tests.output) ? 'known-bug' : 'passed', output: tests.output };
}

async function ask(client: Anthropic, messages: Anthropic.MessageParam[]) {
  const message = await client.messages
    .stream({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      output_config: { effort: 'medium' },
      system: [
        { type: 'text', text: SYSTEM },
        { type: 'text', text: `Project source:\n\n${PROJECT_SOURCE}`, cache_control: { type: 'ephemeral' } },
      ],
      messages,
    })
    .finalMessage();
  if (message.stop_reason === 'refusal') throw new Error('The model declined the request');
  if (message.stop_reason === 'max_tokens') throw new Error('The reply hit max_tokens before finishing');

  const text = message.content.flatMap((block) => (block.type === 'text' ? [block.text] : [])).join('\n');
  const code = text.match(/```(?:ts|typescript)?\s*\n([\s\S]*?)```/)?.[1];
  if (!code) throw new Error(`No code block in the reply:\n${text.slice(0, MAX_LOG_CHARS)}`);
  return { message, code: `${code.trimEnd()}\n` };
}

const feedback = (output: string) =>
  `The test did not pass the checks:\n\n${output.slice(-MAX_FEEDBACK_CHARS)}\n\n` +
  'If the test itself is wrong (rule violation, locator, import, types, timing), fix it. ' +
  'If the application behaves differently from the EXPECTED RESULT, that is a product bug: keep the assertion ' +
  "and pass knownBug('BUG-GEN-<n>', '<one-line summary>') as the test details. Return the full file.";

function writeLog(name: string, testCase: string, firstDraft: string, attempts: Attempt[]) {
  const sections = attempts.map((a) => `## Attempt ${a.n}: ${a.status}\n\n\`\`\`text\n${a.output.trim().slice(-MAX_LOG_CHARS)}\n\`\`\``);
  const log = [
    `# Generator run: ${name}`,
    `- model: \`${MODEL}\`\n- attempts: ${attempts.length}\n- final status: **${attempts.at(-1)?.status}**`,
    `## Input\n\n\`\`\`text\n${testCase.trim()}\n\`\`\``,
    `## First draft\n\n\`\`\`ts\n${firstDraft.trim()}\n\`\`\``,
    ...sections,
  ].join('\n\n');
  writeFileSync(join(OUT_DIR, `${name}.log.md`), `${log}\n`);
}

async function main() {
  const [input, flag, value] = process.argv.slice(2);
  if (!input) throw new Error('Usage: npm run generate -- <test-case.md> [--attempts N]');
  const maxAttempts = flag === '--attempts' ? Number(value) : DEFAULT_ATTEMPTS;

  const testCase = readFileSync(resolve(input), 'utf8');
  const name = basename(input).replace(/\.(md|txt)$/i, '');
  const specPath = join(OUT_DIR, `${name}.spec.ts`);
  const specArg = relative(ROOT, specPath).replace(/\\/g, '/');

  const client = new Anthropic();
  const messages: Anthropic.MessageParam[] = [{ role: 'user', content: `Test case:\n\n${testCase}` }];
  const attempts: Attempt[] = [];
  let firstDraft = '';

  for (let n = 1; n <= maxAttempts; n++) {
    console.log(`[${name}] attempt ${n}: asking ${MODEL}...`);
    const { message, code } = await ask(client, messages);
    firstDraft ||= code;
    writeFileSync(specPath, code);

    const result = check(specArg, code);
    attempts.push({ n, ...result });
    console.log(`[${name}] attempt ${n}: ${result.status}`);
    if (result.status !== 'failed') break;

    messages.push({ role: 'assistant', content: message.content }, { role: 'user', content: feedback(result.output) });
  }

  writeLog(name, testCase, firstDraft, attempts);
  console.log(`[${name}] spec: ${specArg}\n[${name}] log:  generator/output/${name}.log.md`);
  if (attempts.at(-1)?.status === 'failed') process.exitCode = 1;
}

main().catch((error) => {
  if (error instanceof Anthropic.AuthenticationError) console.error('No valid Anthropic credentials: set ANTHROPIC_API_KEY in .env.');
  else if (error instanceof Anthropic.RateLimitError) console.error('Rate limited by the Anthropic API. Retry later.');
  else if (error instanceof Anthropic.APIError) console.error(`Anthropic API error ${error.status}: ${error.message}`);
  else console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
