const ORDER = 6;
const BETA = 2;

/**
 * Corpus chrF (Popović 2015) with the defaults of sacrebleu 2: character n-grams of 1 to 6 letters,
 * spaces removed, recall weighted twice as much as precision. 0 to 100. Character n-grams work for
 * Chinese and Japanese, which have no spaces between words.
 */
export function chrF(hypotheses: readonly string[], references: readonly string[]): number {
  if (hypotheses.length !== references.length) {
    throw new Error(`${hypotheses.length} translations for ${references.length} references`);
  }
  // For each n: n-grams in the translations, in the references, and in both.
  const totals = Array.from({ length: ORDER }, () => ({ hyp: 0, ref: 0, match: 0 }));
  for (const [i, hypothesis] of hypotheses.entries()) {
    const hyp = Array.from(hypothesis.replace(/\s+/gu, ''));
    const ref = Array.from((references[i] ?? '').replace(/\s+/gu, ''));
    for (const [index, total] of totals.entries()) {
      const a = grams(hyp, index + 1);
      const b = grams(ref, index + 1);
      for (const count of a.values()) total.hyp += count;
      for (const count of b.values()) total.ref += count;
      for (const [gram, count] of a) total.match += Math.min(count, b.get(gram) ?? 0);
    }
  }
  let precision = 0;
  let recall = 0;
  let orders = 0;
  for (const { hyp, ref, match } of totals) {
    const eps = 1e-16;
    precision += hyp > 0 ? match / hyp : eps;
    recall += ref > 0 ? match / ref : eps;
    if (hyp > 0 && ref > 0) orders++;
  }
  if (!orders) return 0;
  precision /= orders;
  recall /= orders;
  if (precision + recall === 0) return 0;
  const factor = BETA ** 2;
  return (100 * ((1 + factor) * precision * recall)) / (factor * precision + recall);
}

function grams(chars: readonly string[], n: number): Map<string, number> {
  const out = new Map<string, number>();
  for (let i = 0; i + n <= chars.length; i++) {
    const gram = chars.slice(i, i + n).join('');
    out.set(gram, (out.get(gram) ?? 0) + 1);
  }
  return out;
}
