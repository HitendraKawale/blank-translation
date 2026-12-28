import { formsInOrder } from './check/plural.ts';
import { type ChoiceKind, type MessageNode, parseMessage, printMessage } from './message.ts';

/**
 * A message as plain sentences, for a translation model that cannot keep the message format.
 *
 * A translation model such as NLLB translates sentences well, but it drops tags, translates
 * variable names and cannot write plural forms. So each plural and select case becomes its own
 * sentence, each variable becomes a number, and `#` becomes a number that the target language
 * puts in that plural form. Numbers survive translation in every language we tested.
 */
export type Split =
  | {
      readonly kind: 'sentences';
      /** Plain text to translate, without repeats. */
      readonly sentences: readonly string[];
      /** Puts the translated sentences, in the same order, back into one message. */
      readonly join: (answers: readonly string[]) => string;
    }
  | {
      readonly kind: 'unsupported';
      /** `tags`: an element inside the text. `cases`: too many combinations. `numbers`: no free sample numbers. */
      readonly reason: 'tags' | 'cases' | 'numbers';
    };

export type SplitOptions = { readonly from: string; readonly to: string };

type Choice = MessageNode & { type: 'choice' };
/** One plural or select, with the cases that the translation needs. */
type Dimension = {
  readonly name: string;
  readonly kind: ChoiceKind;
  readonly options: readonly { readonly key: string; readonly samples: readonly number[] }[];
};
type Pick = { readonly key: string; readonly sample?: number };

const MAX_SENTENCES = 36;
// Numbers for variables. Three different digits, so that a model has no reason to change them.
const STAND_INS = [307, 418, 529, 631, 742, 853, 964, 275, 386, 497];

/**
 * Splits a message into sentences.
 *
 * @throws {BlankTranslationError} `invalid-message` when `source` is malformed.
 */
export function splitMessage(source: string, { from, to }: SplitOptions): Split {
  const { inner, wrap } = peel(parseMessage(source));
  const pinned = pinnedTags(inner);
  if (!pinned) return { kind: 'unsupported', reason: 'tags' };

  const taken = numbersIn(inner);
  const variables = new Map<string, number>();
  for (const name of variableNames(inner)) {
    const number = STAND_INS.find((n) => !taken.has(n));
    if (number === undefined) return { kind: 'unsupported', reason: 'numbers' };
    taken.add(number);
    variables.set(name, number);
  }

  const dimensions = choicesOf(inner).map((choice) => dimension(choice, from, to));
  const combinations = combine(dimensions);
  if (combinations.length > MAX_SENTENCES) return { kind: 'unsupported', reason: 'cases' };

  const sentences: string[] = [];
  const order = new Map<string, number>();
  const rendered: { index: number; picks: ReadonlyMap<string, Pick> }[] = [];
  for (const options of combinations) {
    const picks = withSamples(dimensions, options, taken);
    if (!picks) return { kind: 'unsupported', reason: 'numbers' };
    const text = render(inner, picks, variables, from);
    let index = order.get(text);
    if (index === undefined) {
      index = sentences.push(text) - 1;
      order.set(text, index);
    }
    rendered.push({ index, picks });
  }

  // `#` belongs to the nearest plural around it, which is the last plural in the nesting order.
  const innermost = dimensions.findLast((d) => d.kind !== 'select')?.name;
  const kinds = new Map(dimensions.map((d) => [d.name, d.kind]));

  const join = (answers: readonly string[]): string => {
    const leaves = rendered.map(({ index, picks }) => {
      const sentence = sentences[index] ?? '';
      const answer = keepSpace(sentence, answers[index] ?? '');
      return restore(answer, picks, variables, pinned, innermost, kinds, to);
    });
    let at = 0;
    const nest = (depth: number): MessageNode[] => {
      const dimension = dimensions[depth];
      if (!dimension) return leaves[at++] ?? [];
      const cases: Record<string, MessageNode[]> = Object.create(null);
      for (const option of dimension.options) cases[option.key] = nest(depth + 1);
      return [{ type: 'choice', kind: dimension.kind, name: dimension.name, cases }];
    };
    return printMessage(wrap(nest(0)));
  };
  return { kind: 'sentences', sentences, join };
}

/**
 * Takes off elements that a translation cannot misplace: one around the whole text, such as
 * `<x0>Upgrade</x0>`, and an empty one at either end, such as an icon in `<x0/> Settings`.
 */
function peel(nodes: readonly MessageNode[]): {
  inner: readonly MessageNode[];
  wrap: (inner: MessageNode[]) => MessageNode[];
} {
  let inner = nodes;
  const layers: ((content: MessageNode[]) => MessageNode[])[] = [];
  for (;;) {
    const first = inner[0];
    const last = inner.at(-1);
    if (first?.type === 'tag' && first.children.length === 0 && inner.length > 1) {
      inner = inner.slice(1);
      layers.push((content) => [first, ...content]);
    } else if (last?.type === 'tag' && last.children.length === 0 && inner.length > 1) {
      inner = inner.slice(0, -1);
      layers.push((content) => [...content, last]);
    } else if (inner.length === 1 && first?.type === 'tag' && first.children.length > 0) {
      inner = first.children;
      layers.push((content) => [{ type: 'tag', id: first.id, children: content }]);
    } else break;
  }
  return { inner, wrap: (content) => layers.reduceRight((acc, layer) => layer(acc), content) };
}

/**
 * Elements around one variable, such as `<x0>{name}</x0>`. The variable travels as a number, so the
 * element goes back around that number. Gives null when another element is in the text, because a
 * translation model drops it and nothing shows where it belongs.
 */
function pinnedTags(nodes: readonly MessageNode[]): Map<string, number> | null {
  const pinned = new Map<string, number>();
  const loose = new Set<string>();
  const walk = (list: readonly MessageNode[]): boolean =>
    list.every((node) => {
      if (node.type === 'variable' || node.type === 'count') loose.add(node.name);
      if (node.type === 'choice') return Object.values(node.cases).every(walk);
      if (node.type !== 'tag') return true;
      const [only] = node.children;
      if (node.children.length !== 1 || (only?.type !== 'variable' && only?.type !== 'count')) {
        return false;
      }
      const known = pinned.get(only.name);
      pinned.set(only.name, node.id);
      return known === undefined || known === node.id;
    });
  if (!walk(nodes)) return null;
  // "{name}, <x0>{name}</x0>" would need to know which of the two numbers gets the element.
  for (const name of pinned.keys()) if (loose.has(name)) return null;
  return pinned;
}

/** Numbers already in the text, which cannot also stand for a variable. */
function numbersIn(nodes: readonly MessageNode[], found = new Set<number>()): Set<number> {
  for (const node of nodes) {
    // Any decimal digits: "٣٠٧" in Egyptian Arabic is 307 and would read back as a stand-in.
    if (node.type === 'text')
      for (const n of node.value.match(/\p{Nd}+(?:[.,٫]\p{Nd}+)?/gu) ?? [])
        found.add(Number(toAscii(n).replace(/[,٫]/, '.')));
    if (node.type === 'tag') numbersIn(node.children, found);
    if (node.type === 'choice')
      for (const content of Object.values(node.cases)) numbersIn(content, found);
  }
  return found;
}

/**
 * Unicode decimal digits as 0 to 9. Digits come in runs of ten that start at zero, and some runs are
 * next to each other, such as the five styles of mathematical digits, so a digit's value is its
 * distance from the start of the whole run.
 */
export function toAscii(text: string): string {
  return [...text]
    .map((char) => {
      if (!/\p{Nd}/u.test(char)) return char;
      const point = char.codePointAt(0) ?? 0;
      let zero = point;
      while (zero > 0 && /\p{Nd}/u.test(String.fromCodePoint(zero - 1))) zero--;
      return String((point - zero) % 10);
    })
    .join('');
}

function variableNames(nodes: readonly MessageNode[], found = new Set<string>()): Set<string> {
  for (const node of nodes) {
    if (node.type === 'variable') found.add(node.name);
    if (node.type === 'tag') variableNames(node.children, found);
    if (node.type === 'choice')
      for (const content of Object.values(node.cases)) variableNames(content, found);
  }
  return found;
}

/** Every plural and select, outer ones first. A second plural on the same variable is the same one. */
function choicesOf(nodes: readonly MessageNode[], found = new Map<string, Choice>()): Choice[] {
  for (const node of nodes) {
    if (node.type !== 'choice') continue;
    const known = found.get(node.name);
    if (!known) found.set(node.name, node);
    else if (known.kind === node.kind) {
      // Merge the cases, so that a key used only in the second one is not lost.
      found.set(node.name, { ...known, cases: { ...node.cases, ...known.cases } });
    }
    for (const content of Object.values(node.cases)) choicesOf(content, found);
  }
  return [...found.values()];
}

const rulesCache = new Map<string, Intl.PluralRules>();
function rules(locale: string, kind: ChoiceKind): Intl.PluralRules {
  const key = `${kind} ${locale}`;
  let found = rulesCache.get(key);
  if (!found) {
    found = new Intl.PluralRules(locale, { type: kind === 'plural' ? 'cardinal' : 'ordinal' });
    rulesCache.set(key, found);
  }
  return found;
}

// Whole numbers first, because "2 files" reads more naturally than "1.5 files".
const CANDIDATES = [
  ...Array.from({ length: 200 }, (_, i) => i + 1),
  0,
  ...Array.from({ length: 20 }, (_, i) => i + 1.5),
  0.5,
];

function dimension(choice: Choice, from: string, to: string): Dimension {
  const { name, kind, cases } = choice;
  if (kind === 'select') {
    return { name, kind, options: Object.keys(cases).map((key) => ({ key, samples: [] })) };
  }
  const exact = Object.keys(cases).filter((key) => key.startsWith('='));
  const avoid = new Set(exact.map((key) => Number(key.slice(1))));
  const target = rules(to, kind);
  const source = rules(from, kind);
  const options = formsInOrder(target).map((form) => {
    const fits = CANDIDATES.filter((n) => target.select(n) === form);
    // With "=1 {a single file}" in the source, Russian "one" is sampled as 21, which it also covers.
    const preferred = fits.filter((n) => !avoid.has(n));
    const samples = preferred.length ? preferred : fits;
    // Japanese "other" covers 1, but "2 files" shows the model a plural and "1 file" does not.
    const rank = (n: number) => {
      const shown = source.select(n);
      return shown === form ? 0 : shown === 'other' ? 1 : 2;
    };
    return { key: form, samples: samples.toSorted((a, b) => rank(a) - rank(b)) };
  });
  return {
    name,
    kind,
    options: [...exact.map((key) => ({ key, samples: [Number(key.slice(1))] })), ...options],
  };
}

function combine(dimensions: readonly Dimension[]): string[][] {
  let all: string[][] = [[]];
  for (const { options } of dimensions) {
    all = all.flatMap((keys) => options.map((option) => [...keys, option.key]));
    if (all.length > MAX_SENTENCES) break;
  }
  return all;
}

/** Gives each plural in one sentence a different sample number, so that each can be found in the answer. */
function withSamples(
  dimensions: readonly Dimension[],
  keys: readonly string[],
  taken: ReadonlySet<number>,
): Map<string, Pick> | null {
  const used = new Set(taken);
  const picks = new Map<string, Pick>();
  for (const [index, { name, kind, options }] of dimensions.entries()) {
    const option = options.find((o) => o.key === keys[index]);
    if (!option) return null;
    if (kind === 'select') {
      picks.set(name, { key: option.key });
      continue;
    }
    const sample = option.samples.find((n) => !used.has(n));
    if (sample === undefined) return null;
    used.add(sample);
    picks.set(name, { key: option.key, sample });
  }
  return picks;
}

/** The text the source shows for these cases, picked the way the app picks them at run time. */
function render(
  nodes: readonly MessageNode[],
  picks: ReadonlyMap<string, Pick>,
  variables: ReadonlyMap<string, number>,
  from: string,
): string {
  let text = '';
  for (const node of nodes) {
    if (node.type === 'text') text += node.value;
    else if (node.type === 'variable') {
      const sample = picks.get(node.name)?.sample;
      text += String(sample ?? variables.get(node.name));
    } else if (node.type === 'count') text += String(picks.get(node.name)?.sample);
    else if (node.type === 'tag') text += render(node.children, picks, variables, from);
    else if (node.type === 'choice') {
      const pick = picks.get(node.name);
      const { cases } = node;
      let content: readonly MessageNode[] | undefined;
      if (node.kind === 'select') content = cases[pick?.key ?? 'other'];
      else if (pick?.sample !== undefined) {
        content = cases[`=${pick.sample}`] ?? cases[rules(from, node.kind).select(pick.sample)];
      }
      text += render(content ?? cases.other ?? [], picks, variables, from);
    }
  }
  return text;
}

/** A model trims spaces at the ends. "Hi " must stay "Hallo ", or the next word sticks to it. */
function keepSpace(sentence: string, answer: string): string {
  const start = sentence.match(/^\s*/)?.[0] ?? '';
  const end = sentence.match(/\s*$/)?.[0] ?? '';
  return start + answer.trim() + end;
}

/** Turns the numbers in an answer back into variables and `#`. */
function restore(
  answer: string,
  picks: ReadonlyMap<string, Pick>,
  variables: ReadonlyMap<string, number>,
  pinned: ReadonlyMap<string, number>,
  innermost: string | undefined,
  kinds: ReadonlyMap<string, ChoiceKind>,
  to: string,
): MessageNode[] {
  const tokens: { forms: string[]; node: MessageNode }[] = [];
  for (const [name, number] of variables) {
    if (picks.get(name)?.sample !== undefined) continue;
    tokens.push({ forms: written(number, to), node: { type: 'variable', name } });
  }
  for (const [name, { sample }] of picks) {
    if (sample === undefined) continue;
    // Inside another plural, # means that one. The number of an outer plural keeps its formatting as
    // {a, plural, other {#}}: a plain {a} would show 1000 instead of 1,000 or ١٬٠٠٠.
    const count: MessageNode = { type: 'count', name };
    const node: MessageNode =
      name === innermost
        ? count
        : { type: 'choice', kind: kinds.get(name) ?? 'plural', name, cases: { other: [count] } };
    tokens.push({ forms: written(sample, to), node });
  }
  if (!tokens.length) return answer ? [{ type: 'text', value: answer }] : [];
  const byForm = new Map(tokens.flatMap(({ forms, node }) => forms.map((f) => [f, node])));
  const alternatives = [...byForm.keys()]
    .sort((a, b) => b.length - a.length)
    .map((form) => form.replace('.', '\\.'));
  // A digit next to the match means it is part of a longer number, such as 1 in 21.
  const pattern = new RegExp(
    `(?<![\\p{Nd}.,])(?:${alternatives.join('|')})(?![\\p{Nd}]|[.,]\\p{Nd})`,
    'gu',
  );
  const nodes: MessageNode[] = [];
  let last = 0;
  for (const match of answer.matchAll(pattern)) {
    if (match.index > last) nodes.push({ type: 'text', value: answer.slice(last, match.index) });
    const node = byForm.get(match[0]);
    if (node) {
      const id = 'name' in node ? pinned.get(node.name) : undefined;
      nodes.push(id === undefined ? node : { type: 'tag', id, children: [node] });
    }
    last = match.index + match[0].length;
  }
  if (last < answer.length) nodes.push({ type: 'text', value: answer.slice(last) });
  return nodes;
}

/** "1.5" can come back as "1,5" in Polish, and 307 as "٣٠٧" in Egyptian Arabic. */
function written(n: number, locale: string): string[] {
  const plain = String(n);
  const local = new Intl.NumberFormat(locale, {
    useGrouping: false,
    maximumFractionDigits: 3,
  }).format(n);
  return [...new Set([plain, plain.replace('.', ','), local])];
}

/** "Receive" or "Search messages": a label whose sense depends on where it appears. */
export function isShortLabel(source: string): boolean {
  if (/[{<]/.test(source)) return false;
  return (source.match(/\p{L}+/gu) ?? []).length <= 2;
}
