import type { Report } from './check.ts';

/** Glossary terms for one target language: a word of the source, and the words allowed for it. */
export type Terms = Readonly<Record<string, string | readonly string[]>>;

/**
 * The terms whose source word is in the text, at the start of a word and without case, so
 * "withdraw" is found in "Withdrawal" but "vat" is not found in "private".
 */
export function termsIn(text: string, terms: Terms): [string, readonly string[]][] {
  const plain = fold(text);
  return Object.entries(terms).flatMap(([term, allowed]) => {
    const at = new RegExp(`(?<![\\p{L}\\p{N}])${literal(fold(term))}`, 'u');
    return at.test(plain) ? [[term, typeof allowed === 'string' ? [allowed] : allowed]] : [];
  });
}

/**
 * A translation of a text with a glossary term must contain one of its allowed words, without case.
 * The match is anywhere in the text, so a stem such as "widerruf" covers "Widerruf" and
 * "widerrufen", and Japanese, which puts no space between words, works too.
 */
export function checkTerms(source: string, target: string, terms: Terms, report: Report): void {
  const translated = fold(target);
  for (const [term, allowed] of termsIn(source, terms)) {
    if (!allowed.some((word) => translated.includes(fold(word)))) {
      report('review', 'term-missing', `"${term}" should be ${allowed.join(' or ')}`);
    }
  }
}

const fold = (text: string) => text.normalize('NFC').toLowerCase();
const literal = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
