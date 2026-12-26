import { BlankTranslationError } from './errors.ts';

export type ChoiceKind = 'plural' | 'selectordinal' | 'select';

export type MessageNode =
  | { readonly type: 'text'; readonly value: string }
  /** `{name}` */
  | { readonly type: 'variable'; readonly name: string }
  /** `#` inside a plural. `name` is the variable that the plural counts. */
  | { readonly type: 'count'; readonly name: string }
  /** `<x0>...</x0>`, or `<x0/>` with no children. */
  | { readonly type: 'tag'; readonly id: number; readonly children: readonly MessageNode[] }
  | {
      readonly type: 'choice';
      readonly kind: ChoiceKind;
      readonly name: string;
      readonly cases: Readonly<Record<string, readonly MessageNode[]>>;
    };

/** Real messages nest two or three levels. The limit stops a hostile one from overflowing the stack. */
const MAX_DEPTH = 32;
const TAG = /<(\/?)x(\d+)\s*(\/?)>/y;
const NAME = /[\p{L}_][\p{L}\p{N}_.-]*|\d+/uy;
const KEY = /=\d+|[\p{L}_][\p{L}\p{N}_-]*/uy;

/**
 * Reads a message such as `Hi <x0>{name}</x0>, you have {n, plural, one {# file} other {# files}}`.
 *
 * `<` is markup only when it starts a numbered tag, so "fewer than < 5" stays plain text.
 * Quote other special characters with apostrophes: `'{'`.
 *
 * @throws {BlankTranslationError} `invalid-message` when the message is malformed.
 */
export function parseMessage(source: string): MessageNode[] {
  let i = 0;
  let depth = 0;
  const fail = (why: string): never => {
    throw new BlankTranslationError('invalid-message', `${why} at position ${i}`);
  };
  const match = (re: RegExp) => {
    re.lastIndex = i;
    const m = re.exec(source);
    if (m) i = re.lastIndex;
    return m;
  };
  const space = () => {
    while (/\s/.test(source[i] ?? '')) i++;
  };
  const expect = (c: string) => {
    space();
    if (source[i] !== c) fail(`expected ${c}`);
    i++;
  };

  function nodes(plural: string | null, closeTag: number | null, inCase: boolean): MessageNode[] {
    if (++depth > MAX_DEPTH) fail('nested too deeply');
    const list = readNodes(plural, closeTag, inCase);
    depth--;
    return list;
  }

  function readNodes(
    plural: string | null,
    closeTag: number | null,
    inCase: boolean,
  ): MessageNode[] {
    const out: MessageNode[] = [];
    let text = '';
    const flush = () => {
      if (text) out.push({ type: 'text', value: text });
      text = '';
    };
    while (i < source.length) {
      const c = source[i];
      if (c === "'") {
        // '' is an apostrophe. '{ '} '< '> '# start quoted text. Any other apostrophe is itself.
        const next = source[i + 1];
        if (next === "'") {
          text += "'";
          i += 2;
          continue;
        }
        if (next && ('{}<>'.includes(next) || (next === '#' && plural))) {
          i++;
          for (;;) {
            if (i >= source.length) fail('unclosed quote');
            if (source[i] === "'") {
              if (source[i + 1] === "'") {
                text += "'";
                i += 2;
                continue;
              }
              i++;
              break;
            }
            text += source[i++];
          }
          continue;
        }
        text += c;
        i++;
        continue;
      }
      if (c === '}') {
        if (inCase && closeTag === null) {
          flush();
          return out;
        }
        fail('unexpected }');
      }
      if (c === '#' && plural) {
        flush();
        out.push({ type: 'count', name: plural });
        i++;
        continue;
      }
      if (c === '{') {
        flush();
        out.push(brace(plural));
        continue;
      }
      if (c === '<') {
        const m = match(TAG);
        if (m) {
          const id = Number(m[2]);
          if (m[1]) {
            if (closeTag !== id || m[3]) fail(`unexpected </x${id}>`);
            flush();
            return out;
          }
          flush();
          out.push({ type: 'tag', id, children: m[3] ? [] : nodes(plural, id, inCase) });
          continue;
        }
      }
      text += c;
      i++;
    }
    if (closeTag !== null) fail(`unclosed <x${closeTag}>`);
    if (inCase) fail('unclosed {');
    flush();
    return out;
  }

  function brace(plural: string | null): MessageNode {
    i++;
    space();
    const name = match(NAME)?.[0] ?? fail('expected a name');
    space();
    if (source[i] === '}') {
      i++;
      return { type: 'variable', name };
    }
    expect(',');
    space();
    const kind =
      (match(/plural|selectordinal|select/y)?.[0] as ChoiceKind) ?? fail('unknown format');
    expect(',');
    const cases: Record<string, MessageNode[]> = Object.create(null);
    for (;;) {
      space();
      if (source[i] === '}') {
        i++;
        break;
      }
      const key = match(KEY)?.[0] ?? fail('expected a case');
      if (cases[key]) fail(`repeated case ${key}`);
      expect('{');
      cases[key] = nodes(kind === 'select' ? plural : name, null, true);
      expect('}');
    }
    if (!cases.other) fail(`${name} has no other case`);
    return { type: 'choice', kind, name, cases };
  }
  return nodes(null, null, false);
}

/** Writes a message so that `parseMessage` reads back the same nodes. Quotes only what would be misread. */
export function printMessage(nodes: readonly MessageNode[], inPlural = false): string {
  return nodes
    .map((node) => {
      switch (node.type) {
        case 'text':
          return quoteText(node.value, inPlural);
        case 'variable':
          return `{${node.name}}`;
        case 'count':
          return '#';
        case 'tag': {
          const content = printMessage(node.children, inPlural);
          return content ? `<x${node.id}>${content}</x${node.id}>` : `<x${node.id}/>`;
        }
        case 'choice': {
          const plural = node.kind !== 'select' || inPlural;
          const cases = Object.entries(node.cases)
            .map(([key, content]) => `${key} {${printMessage(content, plural)}}`)
            .join(' ');
          return `{${node.name}, ${node.kind}, ${cases}}`;
        }
        default:
          return node satisfies never;
      }
    })
    .join('');
}

function quoteText(text: string, inPlural: boolean): string {
  const special = (at: number) =>
    text[at] === '{' ||
    text[at] === '}' ||
    (text[at] === '#' && inPlural) ||
    (text[at] === '<' && /^<\/?x\d/.test(text.slice(at, at + 4)));
  let out = '';
  for (let i = 0; i < text.length; i++) {
    if (special(i)) {
      let run = '';
      while (i < text.length && (special(i) || text[i] === "'")) run += text[i++];
      i--;
      out += `'${run.replaceAll("'", "''")}'`;
    } else if (text[i] === "'") {
      // "It's" stays as it is. An apostrophe is doubled only where it could start a quote.
      const next = text[i + 1];
      out += next === undefined || "'{}<>#".includes(next) ? "''" : "'";
    } else out += text[i];
  }
  return out;
}
