import type { Translations } from './locales.ts';
import { type MessageNode, parseMessage } from './message.ts';

export type Values = Readonly<Record<string, unknown>>;
export type Message = { readonly nodes: readonly MessageNode[]; readonly locale: string };

const parsed = new Map<string, readonly MessageNode[] | null>();

function read(message: string): readonly MessageNode[] | null {
  let nodes = parsed.get(message);
  if (nodes === undefined) {
    try {
      nodes = parseMessage(message);
    } catch {
      nodes = null;
    }
    parsed.set(message, nodes);
  }
  return nodes;
}

/** The key of a message, or its translations by language when the build wrote them into the code. */
export type MessageId = string | Readonly<Record<string, string>>;

/** The translation, or the source text when there is none or a hand edit broke it. */
export function findMessage(
  translations: Translations,
  id: MessageId | undefined,
  source: string,
): Message {
  const { messages, locale, sourceLocale } = translations;
  const [targets, name] = typeof id === 'object' ? [id, locale] : [messages, id];
  // Without a provider both languages are "en", which can be a translation when the source is German.
  const isSource = locale === sourceLocale;
  const target =
    !isSource && name !== undefined && Object.hasOwn(targets, name) ? targets[name] : undefined;
  const nodes = target === undefined ? null : read(target);
  if (nodes) return { nodes, locale };
  return { nodes: read(source) ?? [{ type: 'text', value: source }], locale: sourceLocale };
}

const plurals = new Map<string, Intl.PluralRules>();

/** The case of a plural or select that fits the value. */
export function pickCase(
  { cases, kind, name }: MessageNode & { type: 'choice' },
  values: Values,
  locale: string,
): readonly MessageNode[] {
  const value = values[name];
  if (kind === 'select') return cases[String(value)] ?? cases.other ?? [];
  const key = `${kind} ${locale}`;
  let rules = plurals.get(key);
  if (!rules) {
    rules = new Intl.PluralRules(locale, { type: kind === 'plural' ? 'cardinal' : 'ordinal' });
    plurals.set(key, rules);
  }
  return cases[`=${value}`] ?? cases[rules.select(Number(value))] ?? cases.other ?? [];
}

const numbers = new Map<string, Intl.NumberFormat>();

/** The number that `#` stands for, written the way the language writes numbers. */
export function formatCount(value: unknown, locale: string): string {
  let format = numbers.get(locale);
  if (!format) {
    format = new Intl.NumberFormat(locale);
    numbers.set(locale, format);
  }
  return format.format(Number(value));
}

export function formatText({ nodes, locale }: Message, values: Values): string {
  let text = '';
  for (const node of nodes) {
    if (node.type === 'text') text += node.value;
    else if (node.type === 'variable') text += values[node.name] ?? '';
    else if (node.type === 'count') text += formatCount(values[node.name], locale);
    else {
      const inner = node.type === 'tag' ? node.children : pickCase(node, values, locale);
      text += formatText({ nodes: inner, locale }, values);
    }
  }
  return text;
}
