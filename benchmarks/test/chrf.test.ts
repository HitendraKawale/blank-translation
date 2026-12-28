import { describe, expect, it } from 'vitest';
import { chrF } from '../src/chrf.ts';

// Expected values from sacrebleu 2 (`sacrebleu.corpus_chrf(hypotheses, [references]).score`).
describe('chrF', () => {
  it.each([
    [['The cat sat on the mat.'], ['The cat is on the mat.'], 67.17273492330233],
    [
      ['Der Vertrag endet nach 30 Tagen.', 'Bitte zahlen Sie die Rechnung.'],
      ['Der Vertrag läuft nach 30 Tagen ab.', 'Bitte begleichen Sie die Rechnung.'],
      64.98663645092205,
    ],
    [['利用規約に同意します'], ['利用規約に同意する'], 66.58324830789084],
    [['😀 emoji ok'], ['😀 emoji fine'], 46.072078064599935],
    [['Der Vertrag endet.'], ['Der Vertrag läuft ab.'], 50.906411],
    [['abc'], ['xyz'], 0],
  ])('%j against %j is %d', (hypotheses, references, expected) => {
    expect(chrF(hypotheses, references)).toBeCloseTo(expected, 5);
  });

  it('is 100 for an exact match', () => {
    expect(chrF(['Bitte zahlen Sie.'], ['Bitte zahlen Sie.'])).toBeCloseTo(100, 10);
  });

  it('refuses lists of different lengths', () => {
    expect(() => chrF(['a'], [])).toThrow('1 translations for 0 references');
  });
});
