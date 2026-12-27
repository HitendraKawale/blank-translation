import type { Report } from './check.ts';

/**
 * One sentence a reader can see in the translation, and the source sentence for the same plural and
 * select cases. A variable is the character VARIABLE, so words on its two sides stay apart.
 */
export type Pair = { readonly source: string; readonly target: string; readonly where: string };

export type MeaningInput = {
  readonly pairs: readonly Pair[];
  readonly locale: string;
  readonly sourceLocale?: string | undefined;
  readonly context?: string | undefined;
};

/** Stands for a variable in the text of a sentence. Not a letter, a space or punctuation. */
export const VARIABLE = '\u0000';

/**
 * Finds answers that keep the format but are not a translation: the source copied back, the wrong
 * alphabet, a note from the model, the context copied in, or the same words in a loop. Small models
 * make these mistakes often. A big model makes them rarely, and the check costs nothing.
 */
export function checkMeaning(
  { pairs, locale, sourceLocale, context }: MeaningInput,
  report: Report,
): void {
  // Each case on its own: a translated case must not hide one left in English, and words of two
  // cases that never show together must not make a match.
  const copied = !sourceLocale || language(sourceLocale) !== language(locale);
  const english = language(locale) === 'en';
  for (const pair of pairs) {
    if (!/\p{L}/u.test(pair.target)) continue;
    const scoped: Report = (severity, code, detail) => report(severity, code, detail + pair.where);
    checkScript(pair, locale, scoped);
    // "Settings" stays "Settings" from en to en-GB.
    if (copied) checkCopied(pair, scoped);
    checkCommentary(pair, english, scoped);
    checkContext(pair, context, scoped);
    checkRepetition(pair, scoped);
  }
}

const words = (text: string): string[] => text.toLowerCase().match(/\p{L}[\p{L}\p{M}]*/gu) ?? [];

/**
 * "Turn off" is a phrase that must change: it has a word in small letters only. "Apple Pay" and
 * "iPhone Pro" may be names that stay the same.
 */
function isPhrase(text: string): boolean {
  const list = text.match(/\p{L}[\p{L}\p{M}]*/gu) ?? [];
  return list.length >= 2 && list.some((word) => /^[\p{Ll}\p{M}]+$/u.test(word));
}

function language(locale: string): string | undefined {
  try {
    return new Intl.Locale(locale).language;
  } catch {
    return undefined;
  }
}

/** Scripts that a language mixes. Intl names these, but Unicode has no single script for them. */
const MIXED: Readonly<Record<string, readonly string[]>> = {
  Jpan: ['Han', 'Hira', 'Kana'],
  Kore: ['Hang', 'Han'],
  Hans: ['Han'],
  Hant: ['Han'],
};
// Latin letters are normal in every language, for names such as "iPhone". Common letters, such as the
// Japanese long vowel mark "ー", belong to no single script.
const SHARED = /\p{Script=Latn}|\p{Script=Zyyy}|\p{Script=Zinh}/u;

function checkScript({ source, target }: Pair, locale: string, report: Report): void {
  let script: string | undefined;
  let letters: RegExp;
  try {
    script = new Intl.Locale(locale).maximize().script;
    if (!script) return;
    const parts = MIXED[script] ?? [script];
    letters = new RegExp(parts.map((part) => `\\p{Script=${part}}`).join('|'), 'u');
  } catch {
    // Not a locale, or a script that this runtime does not know. Other checks still run.
    return;
  }
  const name = new Intl.DisplayNames('en', { type: 'script' }).of(script) ?? script;
  const found = [...target].filter((char) => /\p{L}/u.test(char));
  if (!found.some((char) => letters.test(char))) {
    // A name such as "GitHub" can stay in Latin letters. A phrase such as "Turn off" cannot.
    const severity = isPhrase(source) ? 'reject' : 'review';
    report(severity, 'wrong-script', `no ${name} letters, which ${locale} uses`);
    return;
  }
  const foreign = found.filter(
    (char) => !letters.test(char) && !SHARED.test(char) && !source.includes(char),
  );
  if (foreign.length) {
    report(
      'reject',
      'wrong-script',
      `letters from another script: ${foreign.slice(0, 5).join('')}`,
    );
  }
}

// A link stays as it is in every language, so its parts are not words that should change.
const URL = /https?:\/\/\S+/giu;

function checkCopied({ source, target }: Pair, report: Report): void {
  const all = words(source.replace(URL, ' '));
  const before = new Set(all);
  const after = new Set(words(target.replace(URL, ' ')));
  const kept = [...before].filter((word) => after.has(word)).length;
  // Three words of the source, counted with repeats: "Save save now" is three words.
  if (all.length >= 3 && kept === before.size && isPhrase(source)) {
    report('reject', 'untranslated', 'every word of the source is still in the answer');
  } else if (all.length > 0 && source.trim() === target.trim()) {
    report('review', 'unchanged', 'same as the source');
  } else if (all.length >= 3 && kept / before.size >= 0.8) {
    report('review', 'untranslated', `${kept} of ${before.size} words are the same as the source`);
  }
}

/** The start of an answer that talks about the translation instead of being one. */
const PREAMBLE =
  /^[\s"'“«(*]*(?:sure|certainly|of course|okay|ok|here(?:'s|’s| is| are)|below|translation|translated|note)(?!\p{L})/iu;
const MENTIONS_TRANSLATION = /(?<!\p{L})translat/iu;
const QUOTED = /^\s*["“`][\s\S]*["”`]\s*$/u;

function checkCommentary({ source, target }: Pair, english: boolean, report: Report): void {
  // These notes are English words. In an English translation they can be the real text.
  if (!english && PREAMBLE.test(target) && !PREAMBLE.test(source)) {
    // German "Note" means a grade, and "Okay" can translate "Got it". Alone, a person decides.
    const alone = words(target).length <= 1;
    report(
      alone ? 'review' : 'reject',
      'commentary',
      'the answer starts with a note to the reader',
    );
  } else if (!english && MENTIONS_TRANSLATION.test(target) && !MENTIONS_TRANSLATION.test(source)) {
    report('reject', 'commentary', 'the answer talks about the translation');
  }
  if (QUOTED.test(target) && !QUOTED.test(source)) {
    report('reject', 'commentary', 'the answer is in quotes that the source does not have');
  }
  if (target.includes('\n') && !source.includes('\n')) {
    report('review', 'commentary', 'a line break that the source does not have');
  }
}

/** The model saw the context to choose a sense. Four of its words in a row in the answer mean it was copied in. */
function checkContext({ source, target }: Pair, context: string | undefined, report: Report): void {
  if (!context) return;
  const hint = words(context);
  const size = Math.min(4, hint.length);
  if (size < 3) return;
  const runs = (list: readonly string[]) => {
    const found = new Set<string>();
    for (let i = 0; i + size <= list.length; i++) found.add(list.slice(i, i + size).join(' '));
    return found;
  };
  const inSource = runs(words(source));
  const inTarget = runs(words(target));
  for (const run of runs(hint)) {
    if (inTarget.has(run) && !inSource.has(run)) {
      report('reject', 'context-leaked', `"${run}" is from the context`);
      return;
    }
  }
}

/**
 * Checked per sentence, because three plural forms of Arabic can be the same word, and only against
 * the source sentence of the same case: "Ha ha ha" in one case allows no loop in another.
 */
function checkRepetition({ source, target }: Pair, report: Report): void {
  for (const [pattern, detail] of LOOPS) {
    if (pattern.test(source)) continue;
    if (pattern.test(target)) {
      report('reject', 'repetition', detail);
      return;
    }
  }
}

// Small models can fall into a loop: "Włącz Włącz Włącz", or "設定設定設定設定" without spaces.
const LOOP_WORD = /(?<!\p{L})(\p{L}+)(?:[\s\p{P}]+\1(?!\p{L})){2}/iu;
// The chunk length is capped, so that a long hostile answer cannot make the search slow.
// It never crosses a variable: "{a}個のファイル、{b}個のファイル" shows different numbers.
// biome-ignore lint/suspicious/noControlCharactersInRegex: VARIABLE is a control character on purpose
const LOOP_TEXT = /(\p{L}[^\u0000]{1,29}?)\1{3}/u;
const LOOPS = [
  [LOOP_WORD, 'the same word three times in a row'],
  [LOOP_TEXT, 'the same text four times in a row'],
] as const;
