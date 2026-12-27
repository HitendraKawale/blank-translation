import { describe, expect, test } from 'vitest';
import { transform } from '../src/transform/transform.ts';

const IMPORT = "import { type Translate } from 'blank-translation/react';\n";
// The number argument would make the plugin fail with "t() needs fixed text" if it took the call for t().
const sources = (code: string) => transform(IMPORT + code, 'a.tsx')?.messages.map((m) => m.source);

describe('a translator that something else hides', () => {
  test.each([
    [
      'a for...of variable',
      `function label(props: { t: Translate }, rows: { t: (n: number) => number }[]) {
        props.t('Yes');
        for (const props of rows) props.t(1);
      }`,
    ],
    [
      'a for...in variable',
      `function label(t: Translate, rows: Record<string, number>) {
        t('Yes');
        for (const t in rows) rows[t];
      }`,
    ],
    [
      'a for variable',
      `function label(t: Translate) {
        t('Yes');
        for (let t = 0; t < 2; t++) t.toFixed(1);
      }`,
    ],
    [
      'a catch parameter',
      `function label(props: { t: Translate }) {
        props.t('Yes');
        try { run(); } catch (props) { props.t(1); }
      }`,
    ],
    [
      'a new value for the property',
      `function label(props: { t: Translate }, input: string) {
        props.t('Yes');
        props.t = (text: string) => text.toUpperCase();
        return props.t(input);
      }`,
    ],
    [
      'a local type with the same name',
      `type Props = { t: Translate };
      const top = (props: Props) => props.t('Yes');
      function outer() {
        type Props = { t: (n: number) => number };
        return (props: Props) => props.t(1);
      }`,
    ],
  ])('%s', (_, code) => {
    expect(sources(code)).toEqual(['Yes']);
  });

  test('the outer translator works again after the loop', () => {
    const code = `function label(props: { t: Translate }, rows: { t: (n: number) => number }[]) {
      for (const props of rows) props.t(1);
      return props.t('After');
    }`;
    expect(sources(code)).toEqual(['After']);
  });

  test('a local type that has a Translate is followed too', () => {
    const code = `function outer() {
      type Props = { t: Translate };
      return (props: Props) => props.t('Inner');
    }`;
    expect(sources(code)).toEqual(['Inner']);
  });

  test('a property that gets a translator again is a translator again', () => {
    const code = `function label(props: { t: Translate }, other: Translate) {
      props.t = (text: string) => text;
      props.t = other;
      return props.t('Again');
    }`;
    expect(sources(code)).toEqual(['Again']);
  });
});
