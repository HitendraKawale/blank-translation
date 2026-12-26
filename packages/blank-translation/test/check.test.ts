import { describe, expect, expectTypeOf, test } from 'vitest';
import { checkTranslation, type Verdict } from '../src/index.ts';

const files = '{n, plural, one {# file} other {# files}}';

describe('checkTranslation', () => {
  test.each<[string, string, string, string, Verdict]>([
    [
      'literal <, quoted',
      "Use fewer than '<' 5 items",
      "Użyj mniej niż '<' 5 elementów",
      'pl',
      'accept',
    ],
    ['literal <, bare', 'Use fewer than < 5 items', 'Użyj mniej niż < 5 elementów', 'pl', 'accept'],
    ['literal braces', "Type '{{'name'}}' here", "Wpisz '{{'name'}}' tutaj", 'pl', 'accept'],
    ['self-closing kept', 'Line<x0/>break', 'Podział<x0/>wiersza', 'pl', 'accept'],
    ['self-closing lost', 'Line<x0/>break', 'Podział wiersza', 'pl', 'reject'],
    ['empty pair is self-closing', 'Line<x0></x0>break', 'Podział<x0/>wiersza', 'pl', 'accept'],
    [
      'two similar tags',
      '<x0>Save</x0> or <x1>quit</x1>',
      '<x0>Zapisz</x0> lub <x1>wyjdź</x1>',
      'pl',
      'accept',
    ],
    [
      'tags reordered',
      'Read <x0>the guide</x0> before you <x1>publish</x1>',
      '<x1>公開する</x1>前に<x0>ガイド</x0>をお読みください',
      'ja',
      'accept',
    ],
    [
      'German split verb',
      '<x0>Turn off</x0> {name}',
      '<x0>Schalten</x0> Sie {name} <x0>aus</x0>',
      'de',
      'review',
    ],
    ['Arabic direction marks', '{n} min', '\u202B{n} دقيقة\u202C', 'ar', 'accept'],
    ['unclosed direction mark', '{n} min', '\u202B{n} دقيقة', 'ar', 'reject'],
    [
      'Polish needs few and many',
      files,
      '{n, plural, one {# plik} other {# pliku}}',
      'pl',
      'reject',
    ],
    [
      'Polish complete',
      files,
      '{n, plural, one {# plik} few {# pliki} many {# plików} other {# pliku}}',
      'pl',
      'accept',
    ],
    ['Japanese drops the plural', files, '{n}個のファイル', 'ja', 'accept'],
    ['German drops the plural', files, '{n} Dateien', 'de', 'reject'],
    [
      'number lost in one case',
      files,
      '{n, plural, one {# plik} few {pliki} many {# plików} other {# pliku}}',
      'pl',
      'reject',
    ],
    [
      'number left out for one',
      files,
      '{n, plural, one {eine Datei} other {# Dateien}}',
      'de',
      'accept',
    ],
    [
      'Arabic form for exactly two',
      files,
      '{n, plural, zero {لا ملفات} one {ملف واحد} two {ملفان} few {# ملفات} many {# ملفًا} other {# ملف}}',
      'ar',
      'accept',
    ],
    [
      'Russian "one" is also 21',
      files,
      '{n, plural, one {файл} few {# файла} many {# файлов} other {# файла}}',
      'ru',
      'reject',
    ],
    [
      'Russian "one" from a source without #',
      '{n, plural, one {One file} other {# files}}',
      '{n, plural, one {Один файл} few {# файла} many {# файлов} other {# файла}}',
      'ru',
      'reject',
    ],
    [
      'German "one" from a source without #',
      '{n, plural, one {One file} other {# files}}',
      '{n, plural, one {Eine Datei} other {# Dateien}}',
      'de',
      'accept',
    ],
    ['empty plural case', files, '{n, plural, one {} other {# Dateien}}', 'de', 'reject'],
    [
      'empty select case',
      '{r, select, admin {Yes} other {No}}',
      '{r, select, admin {} other {Nein}}',
      'de',
      'reject',
    ],
    [
      'French "one" is also 0',
      files,
      '{n, plural, one {un fichier} many {# de fichiers} other {# fichiers}}',
      'fr',
      'reject',
    ],
    [
      'select key translated',
      '{g, select, male {He} other {They}} left',
      '{g, select, männlich {Er} other {Sie}} ging',
      'de',
      'reject',
    ],
    ['name translated', 'Hi {name}', 'Hallo {Name}', 'de', 'reject'],
    ['apostrophes', "Don't stop", "N'arrêtez pas l'appareil", 'fr', 'accept'],
    [
      'model adds a comment',
      'Save',
      'Speichern (Here is the translation you asked for, using the formal tone common in software)',
      'de',
      'review',
    ],
    [
      'prototype key',
      '{g, select, constructor {A b} other {C d}}',
      '{g, select, constructor {E f} other {G h}}',
      'de',
      'accept',
    ],
    ['link emptied', '<x0>Upgrade</x0> now', '<x0></x0>Jetzt upgraden', 'de', 'reject'],
    [
      'plural with only "other"',
      '{n, plural, other {Close # tabs}}',
      '{n} Tabs schließen',
      'de',
      'accept',
    ],
    ['only variables left', '{home} vs {away}', '{home} : {away}', 'de', 'review'],
    ['empty answer', 'Save', '', 'de', 'reject'],
  ])('%s', (_, source, target, locale, expected) => {
    expect(checkTranslation({ source, target, locale }).verdict).toBe(expected);
  });

  test('says what is wrong and where', () => {
    const target = '{n, plural, one {# plik} few {pliki} many {# plików} other {# pliku}}';
    expect(checkTranslation({ source: files, target, locale: 'pl' })).toEqual({
      verdict: 'reject',
      issues: [{ severity: 'reject', code: 'variable-lost', detail: 'n when n=few' }],
    });
  });

  test.each([
    ['tags', '<x0>'.repeat(50_000)],
    ['selects', '{a, select, other {'.repeat(50_000)],
    [
      'combinations',
      Array.from({ length: 12 }, (_, i) => `{v${i}, plural, one {a} other {b}}`).join(''),
    ],
  ])('rejects a hostile answer: %s', (_, target) => {
    const result = checkTranslation({ source: 'Hello', target, locale: 'de' });
    expect(result.issues[0]?.code).toBe('malformed');
  });

  test.each(['xx', 'pt_BR', ''])('refuses locale "%s" when a plural needs it', (locale) => {
    const run = () => checkTranslation({ source: files, target: files, locale });
    expect(run).toThrow(expect.objectContaining({ code: 'unsupported-locale' }));
  });

  test('blames the developer, not the model, for a bad source', () => {
    const run = () => checkTranslation({ source: 'Hi {', target: 'Hallo', locale: 'de' });
    expect(run).toThrow(expect.objectContaining({ code: 'invalid-message' }));
  });

  test('has typed verdicts and codes', () => {
    const result = checkTranslation({ source: 'Hi', target: 'Hallo', locale: 'de' });
    expectTypeOf(result.verdict).toEqualTypeOf<Verdict>();
    // @ts-expect-error A misspelled code must not compile.
    expect(result.issues.some((issue) => issue.code === 'tag-los')).toBe(false);
  });
});
