import { mkdtemp, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import loader from '../src/next-loader.ts';
import { messageKey } from '../src/transform/key.ts';

let directory: string;
beforeEach(async () => {
  directory = await realpath(await mkdtemp(join(tmpdir(), 'blank-translation-')));
});
afterEach(() => rm(directory, { recursive: true }));

const write = (name: string, content: string) => writeFile(join(directory, name), content);
const index = (...locales: string[]) =>
  write('index.ts', locales.map((name) => `  ${name}: () => import('./${name}.json'),`).join('\n'));
const locale = (name: string, texts: Record<string, string>, state = 'accepted') =>
  write(
    `${name}.json`,
    JSON.stringify(
      Object.fromEntries(
        Object.entries(texts).map(([source, target]) => [
          messageKey(source),
          { source, target, state },
        ]),
      ),
    ),
  );

function run(code: string, folder = directory) {
  const dependencies: string[] = [];
  let output = '';
  let sourceMap: object | undefined;
  loader.call(
    {
      resourcePath: '/app/page.tsx',
      rootContext: '/app',
      getOptions: () => ({ directory: folder }),
      addDependency: (path) => dependencies.push(path),
      callback: (error, result, map) => {
        if (error) throw error;
        output = result ?? '';
        sourceMap = map;
      },
    },
    `import { T, useT } from 'blank-translation/react';\n${code}`,
  );
  return { output, dependencies, sourceMap };
}

test('puts only the messages of a file into it, in every language', async () => {
  await index('pl', 'ja');
  await locale('pl', { Save: 'Zapisz', Open: 'Otwórz', Elsewhere: 'Gdzie indziej' });
  await locale('ja', { Save: '保存' });
  const { output } = run(`const t = useT(); const a = <T>Save</T>; t('Open');`);
  expect(output).toContain(`<T id={{"pl":"Zapisz","ja":"保存"}} source={"Save"} />`);
  expect(output).toContain(`t('Open', undefined, {"pl":"Otwórz"})`);
  expect(output).not.toContain('Gdzie');
});

test('leaves out text in review and languages that were removed', async () => {
  await index('pl');
  await locale('pl', { Save: 'Zapisz' }, 'review');
  await locale('ja', { Save: '保存' });
  expect(run('<T>Save</T>;').output).toContain(`<T id={{}} source={"Save"} />`);
});

test('reports the files it read, and reads them again after an edit', async () => {
  await index('pl');
  await locale('pl', { Save: 'Zapisz' });
  const { dependencies } = run('<T>Save</T>;');
  expect(dependencies).toEqual([join(directory, 'index.ts'), join(directory, 'pl.json')]);
  await locale('pl', { Save: 'Zachowaj' });
  expect(run('<T>Save</T>;').output).toContain('Zachowaj');
});

test('watches the real files behind a linked folder', async () => {
  await index('pl');
  await locale('pl', { Save: 'Zapisz' });
  const link = `${directory}-link`;
  await symlink(directory, link, 'junction');
  try {
    expect(run('<T>Save</T>;', link).dependencies).toEqual([
      join(directory, 'index.ts'),
      join(directory, 'pl.json'),
    ]);
  } finally {
    await rm(link);
  }
});

test('gives the source map as plain data, which webpack needs', async () => {
  await index();
  const { sourceMap } = run('<T>Save</T>;');
  expect(JSON.parse(JSON.stringify(sourceMap))).toMatchObject({
    version: 3,
    sources: ['page.tsx'],
  });
});

test('does not read translations for a file without messages', () => {
  expect(run('const a = 1;').dependencies).toEqual([]);
});

test('says which folder is missing', () => {
  expect(() => run('<T>Save</T>;')).toThrow(/Could not find .*index\.ts.*"directory"/);
});

test('keeps the key under "#" for the in-app editor in development, and only there', async () => {
  await index('pl');
  await locale('pl', { Inbox: 'Skrzynka' });
  const code = 'export const A = () => <T>Inbox</T>;';
  try {
    vi.stubEnv('NODE_ENV', 'development');
    expect(run(code).output).toContain(`"#":"${messageKey('Inbox')}"`);
    vi.stubEnv('NODE_ENV', 'production');
    expect(run(code).output).not.toContain('"#"');
  } finally {
    vi.unstubAllEnvs();
  }
});
