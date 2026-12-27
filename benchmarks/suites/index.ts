import type { Suite } from '../src/case.ts';
import { business } from './business.ts';
import { embedded } from './embedded.ts';
import { labels } from './labels.ts';
import { legal } from './legal.ts';
import { markup } from './markup.ts';
import { plurals } from './plurals.ts';
import { terms } from './terms.ts';
import { tone } from './tone.ts';

export const SUITES: readonly Suite[] = [
  legal,
  business,
  plurals,
  markup,
  labels,
  terms,
  tone,
  embedded,
];
