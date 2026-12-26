import { TranslationProvider as ClientProvider } from 'blank-translation/react/provider';
import { createElement, type ReactElement, type ReactNode } from 'react';
import { createTranslate, type Translate } from './render.ts';
import { requestTranslations } from './request.ts';

export type { RequestConfig } from './request-config.ts';
export { defineRequest } from './request-config.ts';

/** For async server code, such as `generateMetadata`: `const t = await getT()`. */
export async function getT(): Promise<Translate> {
  return createTranslate(await requestTranslations());
}

/** The language of the current request. */
export async function getLocale(): Promise<string> {
  return (await requestTranslations()).locale;
}

/** Put this in your root layout. It gives client components the language of the request. */
export async function TranslationProvider({
  children,
}: {
  readonly children: ReactNode;
}): Promise<ReactElement> {
  return createElement(ClientProvider, { translations: await requestTranslations(), children });
}
