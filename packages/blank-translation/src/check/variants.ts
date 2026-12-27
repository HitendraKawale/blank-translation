import { BlankTranslationError } from '../errors.ts';
import type { ChoiceKind, MessageNode } from '../message.ts';
import { VARIABLE } from './meaning.ts';

/** How often a tag appears with content and without it, and which tags contain it (-1 is the top level). */
export type TagUse = { full: number; empty: number; parents: Set<number> };

/** One sentence that a reader can see, after each plural and select has picked a case. */
export type Variant = {
  path: Map<string, { kind: ChoiceKind; key: string }>;
  variables: Map<string, number>;
  tags: Map<number, TagUse>;
  length: number;
  /** The words a reader sees, without variables. */
  text: string;
  /** True when the sentence has a letter outside of its variables. */
  hasWords: boolean;
};

const MAX_VARIANTS = 2000;

/** Lists every sentence a message can produce, so that one good plural case cannot hide a bad one. */
export function listVariants(message: readonly MessageNode[]): Variant[] {
  return walk(
    message,
    [
      {
        path: new Map(),
        variables: new Map(),
        tags: new Map(),
        length: 0,
        text: '',
        hasWords: false,
      },
    ],
    -1,
  );
}

function walk(nodes: readonly MessageNode[], start: Variant[], parent: number): Variant[] {
  let variants = start;
  for (const node of nodes) {
    switch (node.type) {
      case 'text':
        for (const v of variants) {
          v.length += node.value.length;
          v.text += node.value;
          v.hasWords ||= /\p{L}/u.test(node.value);
        }
        break;
      case 'variable':
      case 'count':
        for (const v of variants) {
          v.variables.set(node.name, (v.variables.get(node.name) ?? 0) + 1);
          // Keeps the words on its two sides apart for the meaning checks. Not counted in length.
          v.text += VARIABLE;
        }
        break;
      case 'tag':
        for (const v of variants) {
          const use = v.tags.get(node.id) ?? { full: 0, empty: 0, parents: new Set<number>() };
          use[node.children.length ? 'full' : 'empty']++;
          use.parents.add(parent);
          v.tags.set(node.id, use);
        }
        variants = walk(node.children, variants, node.id);
        break;
      case 'choice': {
        const next: Variant[] = [];
        for (const v of variants) {
          for (const [key, content] of casesFor(node, v)) {
            const branch = copy(v);
            if (!branch.path.has(node.name)) branch.path.set(node.name, { kind: node.kind, key });
            for (const result of walk(content, [branch], parent)) next.push(result);
            if (next.length > MAX_VARIANTS) {
              throw new BlankTranslationError(
                'invalid-message',
                `more than ${MAX_VARIANTS} combinations of plural and select cases`,
              );
            }
          }
        }
        variants = next;
      }
    }
  }
  return variants;
}

/** A second plural on the same variable picks the same case as the first one. */
function casesFor(node: MessageNode & { type: 'choice' }, variant: Variant) {
  const chosen = variant.path.get(node.name);
  const all = Object.entries(node.cases);
  if (chosen?.kind !== node.kind) return all;
  const key = node.cases[chosen.key] ? chosen.key : 'other';
  return all.filter(([k]) => k === key);
}

function copy(v: Variant): Variant {
  return {
    path: new Map(v.path),
    variables: new Map(v.variables),
    tags: new Map([...v.tags].map(([id, use]) => [id, { ...use, parents: new Set(use.parents) }])),
    length: v.length,
    text: v.text,
    hasWords: v.hasWords,
  };
}
