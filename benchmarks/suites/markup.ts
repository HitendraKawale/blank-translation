import type { Suite } from '../src/case.ts';

/**
 * Links and emphasis inside a sentence. The words a tag covers move when the word order changes.
 * A sentence model cannot keep a tag around words, so the library leaves those texts for a later
 * model; a tag around a single variable is kept.
 */
export const markup: Suite = {
  name: 'markup',
  title: 'Links and emphasis inside sentences',
  cases: [
    {
      id: 'greeting',
      source: 'Hi <x0>{name}</x0>, welcome back!',
      why: 'A tag around a variable only, which a sentence model can keep.',
    },
    {
      id: 'stock',
      source: 'Only <x0>{count}</x0> left in stock.',
      why: 'A bold number that must stay bold and stay a number.',
    },
    {
      id: 'two-links',
      source: 'By continuing you accept the <x0>terms</x0> and the <x1>privacy policy</x1>.',
      why: 'Two links whose words must each stay inside their own link.',
    },
    {
      id: 'button-name',
      source: 'Click <x0>Save</x0> to keep your changes.',
      why: 'The tagged word names a button, so it must match the translated button.',
    },
    {
      id: 'note',
      source: '<x0>Note:</x0> this action cannot be undone.',
      why: 'A bold lead word whose position moves in right-to-left languages.',
    },
    {
      id: 'read-more',
      source: 'Read the <x0>full story</x0> on our blog.',
      why: 'A link inside a phrase whose word order changes in Japanese and Korean.',
    },
  ],
};
