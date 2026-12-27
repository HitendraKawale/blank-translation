import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { reviewCommand } from '../src/cli/review.ts';
import { blankTranslation } from '../src/index.ts';

let root = '';
let log: string[] = [];
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'bt-review-'));
  log = [];
  await mkdir(join(root, 'locales'), { recursive: true });
  await writeFile(
    join(root, 'locales/de.json'),
    JSON.stringify({ aaaa1111: { source: 'Save', target: 'Speichern', state: 'review' } }),
  );
});
afterEach(() => rm(root, { recursive: true, force: true }));

const review = (extra: { accept?: string[]; reject?: string[] }) =>
  reviewCommand({
    root,
    log: (line) => log.push(line),
    config: blankTranslation({
      sourceLocale: 'en',
      locales: ['en', 'de'],
      model: async () => ({}),
    }),
    ...extra,
  });

test.each([
  ['accept', { accept: [''] }],
  ['reject', { reject: ['  '] }],
])('an empty key for --%s changes nothing, instead of matching every key', async (flag, extra) => {
  expect(await review(extra)).toBe(false);
  expect(log).toContain(
    `error  --${flag} got an empty key. Give a key, the start of one, or "all"`,
  );
  expect(JSON.parse(await readFile(join(root, 'locales/de.json'), 'utf8')).aaaa1111.state).toBe(
    'review',
  );
});
