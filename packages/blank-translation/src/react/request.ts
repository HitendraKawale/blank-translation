import { cache } from 'react';
import type { Translations } from '../locales.ts';

/**
 * Once per request, so that every server component sees the same language. There are no messages in it,
 * because the build already put them into the components. They would make every page larger.
 */
export const requestTranslations: () => Promise<Translations> = cache(async () => {
  // Imported late, because the app's file imports `defineRequest` from this package.
  const { default: request } = await import('blank-translation/request');
  const { has, sourceLocale } = request.locales;
  const locale = await request.locale();
  return { locale: has(locale) ? locale : sourceLocale, sourceLocale, messages: {} };
});
