import { type MessageNode, parseMessage } from '../../packages/blank-translation/src/message.ts';
import type { Check, Language } from './case.ts';

export type CheckResult = { readonly check: string; readonly pass: boolean };

/** Runs the checks that apply to this language. A `term` or `avoid` without words for it is skipped. */
export function runChecks(
  checks: readonly Check[],
  source: string,
  target: string,
  language: Language,
): CheckResult[] {
  const text = fold(target);
  const results: CheckResult[] = [];
  for (const check of checks) {
    if (check.kind === 'keep') {
      results.push({
        check: `keep ${check.text}`,
        pass: target.normalize('NFC').includes(check.text),
      });
    } else if (check.kind === 'digits') {
      const missing = missingNumbers(source, target);
      results.push({
        check: missing.length ? `digits (lost ${missing.join(', ')})` : 'digits',
        pass: !missing.length,
      });
    } else {
      const words = check.words[language];
      if (!words) continue;
      const found = words.some((word) => text.includes(fold(word)));
      results.push({
        check: `${check.kind} ${check.name}`,
        pass: check.kind === 'term' ? found : !found,
      });
    }
  }
  return results;
}

const fold = (text: string) => text.normalize('NFC').toLocaleLowerCase('und');

/**
 * The numbers of the source that the translation lost. Any script's digits count, so "٣٠" is 30.
 * Only text counts: `=0` in a plural is message syntax.
 */
export function missingNumbers(source: string, target: string): string[] {
  const left = numbers(plain(target));
  const missing: string[] = [];
  for (const number of numbers(plain(source))) {
    const at = left.indexOf(number);
    if (at === -1) missing.push(number);
    else left.splice(at, 1);
  }
  return missing;
}

/**
 * The digits of each number in the text. One space, dot, comma or apostrophe between digits is a
 * separator that languages write differently, so "1.5" and "1,5", "1000" and "1 000", and an IBAN in
 * groups of four all give the same digits.
 */
function numbers(text: string): string[] {
  const ascii = cjkNumerals(text).replace(/\p{Nd}/gu, (d) => String(digitValue(d)));
  // \s covers the no-break and thin spaces; ٫ and ٬ are the Arabic decimal and thousands signs.
  return ascii.replace(/(\d)[\s.,'’٫٬](?=\d)/gu, '$1').match(/\d+/g) ?? [];
}

const CJK_DIGITS = '〇一二三四五六七八九';

/** Chinese and Japanese numerals from 0 to 99 as digits, so "十分钟" keeps the 10 of "10 minutes". */
function cjkNumerals(text: string): string {
  return text.replace(
    /([一二三四五六七八九])?十([一二三四五六七八九])?|[〇一二三四五六七八九]/g,
    (all, tens, ones) => {
      if (!all.includes('十')) return String(CJK_DIGITS.indexOf(all));
      const value =
        (tens ? CJK_DIGITS.indexOf(tens) : 1) * 10 + (ones ? CJK_DIGITS.indexOf(ones) : 0);
      return String(value);
    },
  );
}

function digitValue(digit: string): number {
  const code = digit.codePointAt(0) ?? 0;
  // Unicode keeps each script's digits 0 to 9 in a row, so the value is the distance from the first.
  for (let zero = code; zero > code - 10; zero--) {
    if (!/\p{Nd}/u.test(String.fromCodePoint(zero - 1))) return code - zero;
  }
  return 0;
}

/** The words of a message, without variables or tags, for chrF and for counting characters. */
export function plain(message: string): string {
  try {
    const out: string[] = [];
    const walk = (nodes: readonly MessageNode[]) => {
      for (const node of nodes) {
        if (node.type === 'text') out.push(node.value);
        else if (node.type === 'tag') walk(node.children);
        else if (node.type === 'choice') walk(node.cases.other ?? []);
      }
    };
    walk(parseMessage(message));
    return out.join('');
  } catch {
    return message;
  }
}
