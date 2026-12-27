import { describe, expect, test } from 'vitest';
import { checkTranslation, type Verdict } from '../src/index.ts';

type Case = {
  source: string;
  target: string;
  locale: string;
  sourceLocale?: string;
  context?: string;
  verdict: Verdict;
  code?: string;
  absent?: string;
};

const check = ({ verdict: _v, code: _c, absent: _a, ...input }: Case) => checkTranslation(input);

describe('each plural and select case is checked on its own', () => {
  test.each<[string, Case]>([
    [
      'an Arabic plural with one case left in English waits for a person',
      {
        source: '{n, plural, one {file} other {files}}',
        target:
          '{n, plural, zero {ملفات} one {ملف} two {ملفان} few {ملفات} many {ملفًا} other {files}}',
        locale: 'ar',
        verdict: 'review',
        code: 'wrong-script',
      },
    ],
    [
      'a Japanese select with one case left in English',
      {
        source: '{k, select, a {Settings} other {Open settings}}',
        target: '{k, select, a {設定} other {Open settings}}',
        locale: 'ja',
        verdict: 'reject',
        code: 'wrong-script',
      },
    ],
    [
      'two select cases whose words meet only when joined are not a copied context',
      {
        source: '{k, select, find {Find items} other {Open preferences}}',
        target: '{k, select, find {Artikel suchen} other {Einstellungen öffnen}}',
        locale: 'de',
        context: 'Dialogaktionen: Artikel suchen, Einstellungen öffnen.',
        verdict: 'accept',
        absent: 'context-leaked',
      },
    ],
    [
      'a loop in one case, next to a case whose source repeats on purpose',
      {
        source: '{k, select, laugh {Ha ha ha} other {Save}}',
        target: '{k, select, laugh {Ha ha ha} other {Speichern Speichern Speichern}}',
        locale: 'de',
        verdict: 'reject',
        code: 'repetition',
      },
    ],
    [
      'the same Japanese words between variables are not a loop',
      {
        source: '{a} file, {b} files, {c} files, {d} files',
        target: '{a}個のファイル、{b}個のファイル、{c}個のファイル、{d}個のファイル',
        locale: 'ja',
        verdict: 'accept',
        absent: 'repetition',
      },
    ],
  ])('%s', (_, item) => {
    const result = check(item);
    expect(result.verdict).toBe(item.verdict);
    const codes = result.issues.map((issue) => issue.code);
    if (item.code) expect(codes).toContain(item.code);
    if (item.absent) expect(codes).not.toContain(item.absent);
  });

  test('the issue names the case', () => {
    const result = checkTranslation({
      source: '{k, select, a {Settings} other {Open settings}}',
      target: '{k, select, a {設定} other {Open settings}}',
      locale: 'ja',
    });
    expect(result.issues.find((i) => i.code === 'wrong-script')?.detail).toContain('when k=other');
  });
});

describe('the single checks', () => {
  test.each<[string, Case]>([
    [
      'quotes added in an English translation',
      {
        source: 'Speichern',
        target: '"Save"',
        locale: 'en',
        sourceLocale: 'de',
        verdict: 'reject',
        code: 'commentary',
      },
    ],
    [
      'a line break added in an English translation',
      {
        source: 'Speichern',
        target: 'Save\nnow',
        locale: 'en',
        sourceLocale: 'de',
        verdict: 'review',
        code: 'commentary',
      },
    ],
    [
      'a mixed-case name kept in Japanese',
      {
        source: 'iPhone Pro',
        target: 'iPhone Pro',
        locale: 'ja',
        sourceLocale: 'en',
        verdict: 'review',
        code: 'wrong-script',
      },
    ],
    [
      'a phrase with a word in small letters left in English',
      {
        source: 'Turn off',
        target: 'Turn off',
        locale: 'ja',
        verdict: 'reject',
        code: 'wrong-script',
      },
    ],
    [
      'three words with a repeat, copied back',
      {
        source: 'Save save now',
        target: 'Save save now',
        locale: 'de',
        sourceLocale: 'en',
        verdict: 'reject',
        code: 'untranslated',
      },
    ],
    [
      'a link kept as it is',
      {
        source: 'https://example.com/help',
        target: 'https://example.com/help',
        locale: 'de',
        sourceLocale: 'en',
        verdict: 'accept',
        absent: 'untranslated',
      },
    ],
    [
      'German "Note" for a grade',
      { source: 'Grade', target: 'Note', locale: 'de', verdict: 'review', code: 'commentary' },
    ],
    [
      '"Okay" for "Got it"',
      { source: 'Got it', target: 'Okay', locale: 'de', verdict: 'review', code: 'commentary' },
    ],
    [
      'a note before the answer is still rejected',
      {
        source: 'Grade',
        target: 'Note: hier ist die Übersetzung',
        locale: 'de',
        verdict: 'reject',
        code: 'commentary',
      },
    ],
  ])('%s', (_, item) => {
    const result = check(item);
    expect(result.verdict).toBe(item.verdict);
    const codes = result.issues.map((issue) => issue.code);
    if (item.code) expect(codes).toContain(item.code);
    if (item.absent) expect(codes).not.toContain(item.absent);
  });
});
