import { Children, createElement, type FunctionComponent, type ReactElement } from 'react';
import * as jsx from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import { transformWithOxc } from 'vite';
import { expect, test, vi } from 'vitest';
import type { Translations } from '../src/index.ts';
import * as runtime from '../src/react/client.ts';
import { createTranslate, renderMessage } from '../src/react/render.ts';
import { transform } from '../src/transform/transform.ts';

/** Runs the real build step on a component and renders it. */
async function render(code: string, props: object, messages: Record<string, string> = {}) {
  const imports = `import { T, Plural, Select, useT, useLocale } from 'blank-translation/react';\n`;
  const result = transform(`${imports}export function App(props) { ${code} }`, 'app.tsx');
  if (!result) throw new Error('nothing to transform');
  const { code: js } = await transformWithOxc(result.code, 'app.tsx', {
    jsx: { runtime: 'automatic' },
  });
  const body = js.replace(/^import .*$/gm, '').replace(/^export /gm, '');
  const names = Object.keys(runtime);
  const app = new Function('_jsx', '_jsxs', '_Fragment', ...names, `${body}; return App;`)(
    jsx.jsx,
    jsx.jsxs,
    jsx.Fragment,
    ...Object.values(runtime),
  ) as FunctionComponent<object>;
  const bySource = new Map(result.messages.map((m) => [m.source, m.id]));
  const translations: Translations = {
    locale: 'pl',
    sourceLocale: 'en',
    messages: Object.fromEntries(
      Object.entries(messages).map(([source, target]) => [bySource.get(source) ?? source, target]),
    ),
  };
  const page = createElement(app, props);
  return renderToStaticMarkup(
    createElement(runtime.TranslationProvider, { translations, children: page }),
  );
}

const inbox = `return <p><T>Hello <b>{props.name}</b>, you have <a href="/inbox"><Plural value={props.count} one="# message" other="# messages" /></a>.</T></p>;`;
const inboxSource =
  'Hello <x0>{name}</x0>, you have <x1>{count, plural, one {# message} other {# messages}}</x1>.';
const inboxPolish =
  '<x1>{count, plural, one {# wiadomość czeka} few {# wiadomości czekają} many {# wiadomości czeka} other {# wiadomości czeka}}</x1> na ciebie, <x0>{name}</x0>.';

test('shows the translation, with elements in their new place', async () => {
  const polish = { [inboxSource]: inboxPolish };
  expect(await render(inbox, { name: 'Ada', count: 3 }, polish)).toBe(
    '<p><a href="/inbox">3 wiadomości czekają</a> na ciebie, <b>Ada</b>.</p>',
  );
  expect(await render(inbox, { name: 'Ada', count: 12_345 }, polish)).toContain(
    '12\u00a0345 wiadomości',
  );
});

test('shows the source text when a translation is missing or broken', async () => {
  const english = '<p>Hello <b>Ada</b>, you have <a href="/inbox">1 message</a>.</p>';
  expect(await render(inbox, { name: 'Ada', count: 1 })).toBe(english);
  expect(await render(inbox, { name: 'Ada', count: 1 }, { [inboxSource]: 'Oops {' })).toBe(english);
});

test('never turns a value into markup or into message syntax', async () => {
  const html = await render('return <T>Hi {props.name}</T>;', { name: '<x0>{x}</x0>' }, {});
  expect(html).toBe('Hi &lt;x0&gt;{x}&lt;/x0&gt;');
});

test('select, spaces, empty elements and t()', async () => {
  const code = `const t = useT(); return <p title={t('Hi {name}', { name: 'Ada' })}><T>You are <Select value={props.role} admin="an admin" other="a member" /><br />now </T>{useLocale()}</p>;`;
  expect(await render(code, { role: 'admin' }, { 'Hi {name}': 'Cześć {name}' })).toBe(
    '<p title="Cześć Ada">You are an admin<br/>now pl</p>',
  );
  expect(await render(code, { role: 'toString' })).toContain('a member');
});

test.each([
  ['text child of a component', '<T>Hi <props.Up>{props.name}</props.Up></T>', 'Hi <b>ADA</b>'],
  ['function child', '<T>Hi <props.Call>{(n) => n + 1}</props.Call></T>', 'Hi <b>2</b>'],
  [
    'option',
    '<T>Pick <select defaultValue="Ada"><option>{props.name}</option></select></T>',
    'Pick <select><option selected="">Ada</option></select>',
  ],
  ['spaces only', '<>a<T> </T>b</>', 'a b'],
  ['nothing', '<>a<T>{/* later */}</T>b</>', 'ab'],
  ['values with commas', '<T>Hi {(1, props.name)}</T>', 'Hi Ada'],
])('renders like React without <T>: %s', async (_, jsx, html) => {
  const Up = ({ children }: { children: string }) =>
    createElement('b', null, children.toUpperCase());
  const Call = ({ children }: { children: (n: number) => number }) =>
    createElement('b', null, children(1));
  expect(await render(`return ${jsx};`, { name: 'Ada', Up, Call })).toBe(html);
});

test('an element can appear twice in a translation, and keeps its own key', () => {
  const element = createElement('b', { key: 'ada' });
  const german = '<x0>Schalte</x0> es <x0>aus</x0>';
  const tree = renderMessage(
    { id: 'a', source: '', elements: [element] },
    { locale: 'de', sourceLocale: 'en', messages: { a: german } },
  ) as ReactElement<{ children: ReactElement[] }>;
  const keys = Children.toArray(tree.props.children).map((child) => (child as ReactElement).key);
  // React writes the colon in a key as =2.
  expect(keys.filter(Boolean)).toEqual(['.$x0=2ada', '.$x0=2ada/1']);
});

test('warns once about a t() that the plugin did not see', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const t = createTranslate({ locale: 'de', sourceLocale: 'en', messages: {} });
  expect([t('Hi {name}', { name: 'Ada' }), t('Hi {name}', { name: 'Bo' })]).toEqual([
    'Hi Ada',
    'Hi Bo',
  ]);
  expect(warn).toHaveBeenCalledTimes(1);
  warn.mockRestore();
});

test('explains a missing plugin', () => {
  const element = createElement(runtime.T, { children: 'Hi' });
  expect(() => renderToStaticMarkup(element)).toThrow(
    expect.objectContaining({ code: 'missing-plugin' }),
  );
});

test('without a provider shows the source text, also when it is not English', () => {
  const props = { id: { en: 'Something broke' }, source: 'Etwas ist kaputt' };
  expect(renderToStaticMarkup(createElement(runtime.T, props as object as runtime.TProps))).toBe(
    'Etwas ist kaputt',
  );
});
