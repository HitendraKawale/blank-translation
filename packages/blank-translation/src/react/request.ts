import { cache } from 'react';
import type { Translations } from '../locales.ts';

/** Once per request, so that every server component sees the same language. */
export const requestTranslations: () => Promise<Translations> = cache(async () => {
  // Imported late, because the app's file imports `defineRequest` from this package.
  const { default: request } = await import('blank-translation/request');
  return request.locales.load(await request.locale());
});
