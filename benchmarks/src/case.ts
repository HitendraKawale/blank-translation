/** The ten target languages. English is always the source. */
export const LANGUAGES = ['pl', 'ja', 'ar', 'de', 'fr', 'es', 'zh', 'ko', 'hi', 'ru'] as const;
export type Language = (typeof LANGUAGES)[number];

/** Accepted words for some languages. A language left out is not checked. */
export type PerLanguage = Partial<Readonly<Record<Language, readonly string[]>>>;

/**
 * A fact about a translation that a program can decide without a person.
 * `keep`: this text is in every translation, unchanged (an IBAN, a brand, a command).
 * `term`: one of these words is in the translation (the established legal or business term). A word
 *   may be a stem, such as "widerruf" for "widerrufen". With `whole`, it must be a whole word, for a
 *   label whose meaning a longer word changes: "Buch" (a book) is not "Buchen" (to book).
 * `avoid`: none of these is in the translation (a false friend, a date left in US order).
 * `digits`: every number of the source is in the translation, in any script or decimal style.
 */
export type Check =
  | { readonly kind: 'keep'; readonly text: string }
  | {
      readonly kind: 'term';
      readonly name: string;
      readonly words: PerLanguage;
      readonly whole?: boolean;
    }
  | { readonly kind: 'avoid'; readonly name: string; readonly words: PerLanguage }
  | { readonly kind: 'digits' };

export type Case = {
  readonly id: string;
  /** English source in message format. */
  readonly source: string;
  readonly context?: string;
  /** What makes this text hard, in one sentence. */
  readonly why: string;
  readonly checks?: readonly Check[];
};

export type Suite = {
  readonly name: string;
  readonly title: string;
  readonly cases: readonly Case[];
};

export const keep = (text: string): Check => ({ kind: 'keep', text });
export const term = (
  name: string,
  words: PerLanguage,
  options: { whole?: boolean } = {},
): Check => ({
  kind: 'term',
  name,
  words,
  ...(options.whole ? { whole: true } : {}),
});
export const avoid = (name: string, words: PerLanguage): Check => ({ kind: 'avoid', name, words });
export const digits: Check = { kind: 'digits' };
