import { MockLanguageModelV4 } from 'ai/test';
import { expect, test } from 'vitest';
import { aiSdk } from '../src/ai-sdk.ts';

type Prompt = {
  messages: { id: string; text: string }[];
  pluralForms: string[];
  terms?: Record<string, string[]>;
};
type Answer = { id: string; text: string }[];

/** An AI SDK model that answers with what `reply` returns. */
const model = (reply: (prompt: Prompt) => Answer) =>
  new MockLanguageModelV4({
    doGenerate: async ({ prompt }) => {
      const user = prompt.find((message) => message.role === 'user');
      const part = user?.content[0];
      const request = JSON.parse(part && 'text' in part ? part.text : '{}') as Prompt;
      return {
        content: [{ type: 'text', text: JSON.stringify({ translations: reply(request) }) }],
        finishReason: { unified: 'stop', raw: undefined },
        usage: {
          inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
          outputTokens: { total: 1, text: 1, reasoning: 0 },
        },
        warnings: [],
      };
    },
  });

const request = {
  from: 'en',
  to: 'pl',
  messages: [
    { id: 'aaaaaaaa11', source: 'Save' },
    { id: 'aaaaaaaa22', source: 'Delete' },
  ],
};

test('matches answers to texts, also when two keys start the same', async () => {
  const translate = aiSdk(
    model(({ messages }) => messages.map((m) => ({ id: m.id, text: `PL ${m.text}` }))),
  );
  expect(await translate(request)).toEqual({ aaaaaaaa11: 'PL Save', aaaaaaaa22: 'PL Delete' });
});

test.each<[string, (prompt: Prompt) => Answer]>([
  [
    'counts instead of copying the ids',
    ({ messages }) => messages.map((m, i) => ({ id: `${i + 1}`, text: m.text })),
  ],
  ['uses an id twice', ({ messages: [m] }) => [m, m].map((x) => ({ id: x?.id ?? '', text: 'x' }))],
])('trusts nothing from a model that %s', async (_, reply) => {
  expect(await aiSdk(model(reply))(request)).toEqual({});
});

test('names the plural forms of the language', async () => {
  let forms: string[] = [];
  await aiSdk(
    model((prompt) => {
      forms = prompt.pluralForms;
      return [];
    }),
  )(request);
  expect(forms.sort()).toEqual(['few', 'many', 'one', 'other']);
});

test('sends the glossary words of the request', async () => {
  let seen: Prompt['terms'];
  await aiSdk(
    model((prompt) => {
      seen = prompt.terms;
      return [];
    }),
  )({ ...request, terms: { withdraw: ['odstąp'] } });
  expect(seen).toEqual({ withdraw: ['odstąp'] });
});
