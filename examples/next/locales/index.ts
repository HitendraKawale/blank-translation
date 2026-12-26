// Written by `blank-translation translate` from your setup file. Commit it, but do not edit it.
import { defineLocales } from 'blank-translation';

export const locales = defineLocales('en', {
  pl: () => import('./pl.json'),
  ja: () => import('./ja.json'),
  ar: () => import('./ar.json'),
});
