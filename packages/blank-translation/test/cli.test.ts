import { mkdir, mkdtemp, readdir, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { checkCommand, translateCommand } from '../src/cli/commands.ts';
import { scan } from '../src/cli/scan.ts';
import { blankTranslation, type Model } from '../src/index.ts';
import { compactLocaleFile } from '../src/locale-files.ts';
import type { LocaleEntry } from '../src/locales.ts';

let root = '';
let log: string[] = [];
let asked: string[] = [];
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'bt-'));
  await mkdir(join(root, 'src'));
  log = [];
  asked = [];
});
afterEach(() => rm(root, { recursive: true }));

const page = (jsx: string) =>
  writeFile(
    join(root, 'src/page.tsx'),
    `import { T } from 'blank-translation/react';\nexport const Page = () => <>${jsx}</>;`,
  );
const german: Model = async ({ messages }) => {
  asked.push(...messages.map((m) => m.source));
  return Object.fromEntries(messages.map((m) => [m.id, m.source.replace('Save', 'Speichern')]));
};
const options = (model = german) => ({
  root,
  log: (line: string) => log.push(line),
  config: blankTranslation({ sourceLocale: 'en', locales: ['en', 'de'], model }),
});
const file = () => join(root, 'locales/de.json');
const entries = async () =>
  Object.values(JSON.parse(await readFile(file(), 'utf8')) as Record<string, LocaleEntry>);

test('translates new text once and writes the files', async () => {
  await page('<T>Save</T><T>Save</T>');
  expect(await translateCommand(options())).toBe(true);
  expect(await entries()).toEqual([{ source: 'Save', target: 'Speichern', state: 'accepted' }]);
  expect(await readFile(join(root, 'locales/index.ts'), 'utf8')).toContain(
    "de: () => import('./de.json')",
  );
  expect(await readdir(join(root, 'locales'))).toEqual(['de.json', 'index.ts']);
  await translateCommand(options());
  expect(asked).toEqual(['Save']);
  expect(log.at(-1)).toBe('de       nothing new');
});

test('never overwrites a hand edit, and deletes unused text only when asked', async () => {
  await page('<T>Save</T>');
  await translateCommand(options());
  await writeFile(file(), (await readFile(file(), 'utf8')).replace('Speichern', 'Sichern'));
  await page('<T>Save</T><T>Save all</T>');
  await translateCommand(options());
  expect((await entries()).map((e) => e.target).sort()).toEqual(['Sichern', 'Speichern all']);
  await page('<T>Save all</T>');
  await translateCommand(options());
  expect(await entries()).toHaveLength(2);
  await translateCommand({ ...options(), prune: true });
  expect((await entries()).map((e) => e.target)).toEqual(['Speichern all']);
});

test('keeps text for review out of the app', async () => {
  await page('<T>Blank</T>');
  await translateCommand(options());
  expect((await entries())[0]?.state).toBe('review');
  expect(compactLocaleFile(await readFile(file(), 'utf8'), 'de.json')).toBe('{}');
});

test('reports a text that could not be translated and does not save it', async () => {
  await page('<T>Save</T>');
  const broken = options(async ({ messages }) =>
    Object.fromEntries(messages.map((m) => [m.id, '{'])),
  );
  expect(await translateCommand(broken)).toBe(false);
  expect(await entries()).toEqual([]);
  expect(log.join('\n')).toContain('src/page.tsx:2');
});

test('check finds missing and broken translations', async () => {
  await page('<T>Save {name}</T>');
  expect(await checkCommand(options())).toBe(false);
  expect(log.join('\n')).toContain('missing  src/page.tsx:2');
  await translateCommand(options());
  expect(await checkCommand(options())).toBe(true);
  await writeFile(
    file(),
    (await readFile(file(), 'utf8')).replace('Speichern {name}', 'Speichern'),
  );
  expect(await checkCommand(options())).toBe(false);
  expect(log.join('\n')).toContain('variable-lost');
});

test('does not touch a locale file it cannot read', async () => {
  await page('<T>Save</T>');
  await mkdir(join(root, 'locales'));
  await writeFile(file(), '{ broken');
  await expect(translateCommand(options())).rejects.toThrow('not valid JSON');
  expect(await readFile(file(), 'utf8')).toBe('{ broken');
});

test('keeps what another person or program saves while it runs', async () => {
  await page('<T>Save</T>');
  await translateCommand(options());
  await page('<T>Save</T><T>Save all</T>');
  const slow: Model = async (request) => {
    const edited = (await readFile(file(), 'utf8')).replace('Speichern', 'Sichern');
    await writeFile(
      file(),
      edited.replace(
        '{',
        '{ "other": { "source": "a", "target": "b", "state": "accepted", "note": "mine" },',
      ),
    );
    return german(request);
  };
  await translateCommand(options(slow));
  expect((await entries()).map((e) => e.target).sort()).toEqual(['Sichern', 'Speichern all', 'b']);
  expect(await readFile(file(), 'utf8')).toContain('"note": "mine"');
});

test('refuses to run twice at the same time, and cleans up after a killed run', async () => {
  await page('<T>Save</T>');
  const results = await Promise.allSettled([
    translateCommand(options()),
    translateCommand(options()),
  ]);
  expect(results.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected']);
  expect(asked).toEqual(['Save']);
  await writeFile(join(root, 'locales/.translate.lock'), '999999999');
  expect(await translateCommand(options())).toBe(true);
  expect(await readdir(join(root, 'locales'))).toEqual(['de.json', 'index.ts']);
});

test('finds text in routes called public, in linked folders and in extra folders', async () => {
  const code = (text: string) =>
    `import { T } from 'blank-translation/react';\nexport const A = () => <T>${text}</T>;`;
  const shared = await mkdtemp(join(tmpdir(), 'bt-shared-'));
  await mkdir(join(root, 'app/public'), { recursive: true });
  await mkdir(join(root, 'dist'));
  await writeFile(join(root, 'app/public/page.tsx'), code('Public'));
  await writeFile(join(root, 'dist/page.tsx'), code('Built'));
  await writeFile(join(root, 'app/page.test.tsx'), code('Test'));
  await writeFile(join(shared, 'button.tsx'), code('Shared'));
  await symlink(root, join(root, 'app/circle'));
  const sources = async (include?: string[]) =>
    [...(await scan(root, include)).messages.values()].map((m) => m.source).sort();
  expect(await sources()).toEqual(['Public']);
  expect(await sources([shared])).toEqual(['Public', 'Shared']);
  await symlink(shared, join(root, 'app/shared'));
  expect(await sources()).toEqual(['Public', 'Shared']);
  await rm(shared, { recursive: true });
});

test('creates every locale file that the index imports', async () => {
  await page('<T>Save</T>');
  const config = blankTranslation({
    sourceLocale: 'en',
    locales: ['en', 'de', 'pt-BR'],
    model: german,
  });
  await translateCommand({ ...options(), config, locales: ['de'] });
  expect(await readFile(join(root, 'locales/index.ts'), 'utf8')).toContain(
    `'pt-BR': () => import('./pt-BR.json')`,
  );
  expect(await readFile(join(root, 'locales/pt-BR.json'), 'utf8')).toBe('{}\n');
});
