import { BlankTranslationError } from '../errors.ts';
import type { ChoiceKind } from '../message.ts';

export type PluralForms = {
  /** Every form the language has. */
  readonly all: ReadonlySet<string>;
  /** Forms that a whole number from 0 to 1000 can select. Polish "other", for example, only matches fractions. */
  readonly common: ReadonlySet<string>;
};

const cache = new Map<string, PluralForms>();

export function pluralForms(locale: string, kind: Exclude<ChoiceKind, 'select'>): PluralForms {
  const key = `${kind}:${locale}`;
  const known = cache.get(key);
  if (known) return known;
  // For a language it does not know, Intl silently uses the machine's own locale. The result would differ per machine.
  if (!isSupported(locale)) {
    throw new BlankTranslationError(
      'unsupported-locale',
      `"${locale}" is not a locale with plural rules in this runtime. Use a BCP 47 tag such as "pt-BR".`,
    );
  }
  const rules = new Intl.PluralRules(locale, { type: kind === 'plural' ? 'cardinal' : 'ordinal' });
  const common = new Set<string>();
  for (let n = 0; n <= 1000; n++) common.add(rules.select(n));
  const forms = { all: new Set<string>(rules.resolvedOptions().pluralCategories), common };
  cache.set(key, forms);
  return forms;
}

function isSupported(locale: string): boolean {
  try {
    return Intl.PluralRules.supportedLocalesOf(locale).length > 0;
  } catch {
    return false;
  }
}
