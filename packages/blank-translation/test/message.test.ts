import * as fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import {
  BlankTranslationError,
  checkTranslation,
  type MessageNode,
  parseMessage,
} from '../src/index.ts';

test('reads variables, tags and plurals', () => {
  expect(parseMessage('Hi <x0>{name}</x0>, {n, plural, other {# new}}')).toEqual([
    { type: 'text', value: 'Hi ' },
    { type: 'tag', id: 0, children: [{ type: 'variable', name: 'name' }] },
    { type: 'text', value: ', ' },
    {
      type: 'choice',
      kind: 'plural',
      name: 'n',
      cases: {
        other: [
          { type: 'count', name: 'n' },
          { type: 'text', value: ' new' },
        ],
      },
    },
  ]);
});

test.each(['{', '{n', '<x0>open', 'close</x0>', '{n, plural, one {#}}', "'{open quote"])(
  'refuses %s',
  (bad) => {
    expect(() => parseMessage(bad)).toThrow(BlankTranslationError);
  },
);

// Prints a message independently of the parser, so that the two can be compared.
// A run of special characters shares one pair of quotes, because '{''}' would read as {'}.
const quote = (text: string) =>
  text.replace(/'+|[{}<>#][{}<>#']*/g, (run) => {
    const doubled = run.replaceAll("'", "''");
    return run.startsWith("'") ? doubled : `'${doubled}'`;
  });

const print = (nodes: readonly MessageNode[]): string => nodes.map(printNode).join('');

function printNode(node: MessageNode): string {
  switch (node.type) {
    case 'text':
      return quote(node.value);
    case 'variable':
      return `{${node.name}}`;
    case 'count':
      return '#';
    case 'tag':
      return `<x${node.id}>${print(node.children)}</x${node.id}>`;
    case 'choice': {
      const cases = Object.entries(node.cases).map(
        ([key, content]) => `${key} {${print(content)}}`,
      );
      return `{${node.name}, ${node.kind}, ${cases.join(' ')}}`;
    }
  }
}

const name = fc.constantFrom('name', 'count', 'user_id');
const text = fc
  .string({ unit: 'grapheme', minLength: 1 })
  .map((value): MessageNode => ({ type: 'text', value }));
const variable = name.map((n): MessageNode => ({ type: 'variable', name: n }));
// Two texts side by side would be read back as one, so a variable separates them.
const line = fc.array(fc.tuple(variable, text), { maxLength: 3 }).map((pairs) => pairs.flat());
const message = fc.tuple(line, line, name, fc.nat(9)).map(([a, b, n, id]): MessageNode[] => [
  { type: 'tag', id, children: a },
  {
    type: 'choice',
    kind: 'plural',
    name: n,
    cases: { one: b, other: [{ type: 'count', name: n }, ...b] },
  },
]);

describe('any input', () => {
  test('a printed message reads back the same', () => {
    fc.assert(
      fc.property(message, (nodes) => {
        // `#` is quoted everywhere here, but is only special inside a plural, so compare the plural part.
        expect(parseMessage(print(nodes.slice(1)))).toEqual(nodes.slice(1));
      }),
    );
  });

  test('a message is never rejected as its own translation', () => {
    fc.assert(
      fc.property(message, (nodes) => {
        const source = print(nodes);
        const { issues } = checkTranslation({ source, target: source, locale: 'en' });
        const structural = issues.filter(
          (i) => i.severity === 'reject' && !/control|direction/.test(i.code),
        );
        expect(structural).toEqual([]);
      }),
    );
  });

  test('model output never throws', () => {
    const piece = fc.constantFrom(
      '{',
      '}',
      "'",
      '#',
      '<x0>',
      '</x0>',
      '<x1/>',
      'n',
      ', plural, ',
      'one {',
      'other {',
      ' ',
      'é',
    );
    const answer = fc.oneof(
      fc.string({ unit: 'binary' }),
      fc.array(piece).map((p) => p.join('')),
    );
    fc.assert(
      fc.property(answer, (target) => {
        checkTranslation({ source: 'Hi <x0>{n}</x0>', target, locale: 'pl' });
      }),
      { numRuns: 5000 },
    );
  });
});
