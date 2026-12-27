import { cloneElement, createElement, Fragment, type ReactElement, type ReactNode } from 'react';
import { BlankTranslationError } from '../errors.ts';
import {
  findMessage,
  formatCount,
  formatText,
  type MessageId,
  pickCase,
  type Values,
} from '../format.ts';
import type { Translations } from '../locales.ts';
import type { MessageNode } from '../message.ts';

/** What the bundler plugin writes in place of the children of `<T>`. */
export type CompiledProps = {
  readonly id: MessageId;
  readonly source: string;
  readonly values?: Values;
  readonly elements?: readonly ReactElement[];
  readonly before?: boolean;
  readonly after?: boolean;
};

export type Translate = (
  /** Fixed text in your source language. `{name}` is a variable. */
  source: string,
  values?: Readonly<Record<string, string | number>>,
) => string;

export function renderMessage(props: object, translations: Translations): ReactNode {
  if (!('source' in props)) throw missingPlugin();
  const { id, source, values = {}, elements = [], before, after } = props as CompiledProps;
  const { nodes, locale } = findMessage(translations, id, source);

  const uses = new Map<string, number>();
  const render = (list: readonly MessageNode[]): ReactNode[] => {
    const children: ReactNode[] = [];
    const add = (child: ReactNode) => {
      // One string instead of several, because <option> and many components expect plain text.
      const last = children.at(-1);
      if (typeof child === 'string' && typeof last === 'string')
        children[children.length - 1] = last + child;
      else children.push(child);
    };
    for (const node of list) {
      switch (node.type) {
        case 'text':
          add(node.value);
          break;
        case 'variable':
          // As it is, so that a component inside <T> gets the same children as without <T>.
          children.push(values[node.name] as ReactNode);
          break;
        case 'count':
          add(formatCount(values[node.name], locale));
          break;
        case 'choice':
          for (const child of render(pickCase(node, values, locale))) add(child);
          break;
        case 'tag': {
          const element = elements[node.id] ?? createElement(Fragment);
          // The number of the element is its key, so React keeps it when a language moves it. A language can
          // also use it twice, and the developer's own key still resets the component when it changes.
          const base = element.key === null ? `x${node.id}` : `x${node.id}:${element.key}`;
          const use = uses.get(base) ?? 0;
          uses.set(base, use + 1);
          const key = use === 0 ? base : `${base}/${use}`;
          children.push(cloneElement(element, { key }, ...render(node.children)));
          break;
        }
        default:
          node satisfies never;
      }
    }
    return children;
  };
  const words = render(nodes);
  if (editing()) {
    // A box-less element tells the in-app editor which words came from which source text. The
    // source, not the key, because the Next.js plugin can write the translations into the code.
    words.splice(
      0,
      words.length,
      createElement(
        'bt-t',
        { key: 'bt', 'data-bt-source': source, style: { display: 'contents' } },
        ...words,
      ),
    );
  }
  return createElement(Fragment, null, before ? ' ' : null, ...words, after ? ' ' : null);
}

// The plugins replace this exact text with "1" in development, on the server and in the browser.
declare const process: { readonly env: Readonly<Record<string, string | undefined>> };

function editing(): boolean {
  try {
    return process.env.BLANK_TRANSLATION_EDITOR === '1';
  } catch {
    // A runtime without process, and no plugin that replaced the text.
    return false;
  }
}

const warned = new Set<string>();

export const createTranslate = (translations: Translations): Translate => {
  // The plugin adds the third argument.
  return (source: string, values: Values = {}, id?: MessageId) => {
    if (id === undefined && !warned.has(source)) {
      warned.add(source);
      const { console } = globalThis as { console?: { warn(message: string): void } };
      console?.warn(
        `blank-translation: t(${JSON.stringify(source)}) stays untranslated, because the bundler plugin did not see where this t comes from. Call the result of useT() or getT() directly, or give a parameter the type Translate.`,
      );
    }
    return formatText(findMessage(translations, id, source), values);
  };
};

export const missingPlugin = (): BlankTranslationError =>
  new BlankTranslationError(
    'missing-plugin',
    'The Blank Translation plugin did not process this <T>. Add blankTranslation() from "blank-translation/vite" or withBlankTranslation() from "blank-translation/next" to your config.',
  );
