import type { Locales } from '../locales.ts';

export type RequestConfig = {
  /** From the generated `locales/index.ts`. */
  readonly locales: Pick<Locales<string>, 'has' | 'sourceLocale'>;
  /** Finds the language of a request: a route parameter, a cookie, a header or your user's setting. */
  readonly locale: () => string | undefined | Promise<string | undefined>;
};

/** Default export of `translation.request.ts`, which tells server components their language. */
export const defineRequest = (config: RequestConfig): RequestConfig => config;
