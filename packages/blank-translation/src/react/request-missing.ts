import { BlankTranslationError } from '../errors.ts';
import { defineLocales } from '../locales.ts';
import type { RequestConfig } from './request-config.ts';

// The Next.js plugin replaces this module with the app's own `translation.request.ts`.
const missing = (): never => {
  throw new BlankTranslationError(
    'missing-request-file',
    'Server components need translation.request.ts, and withBlankTranslation() in next.config.ts.',
  );
};
const request: RequestConfig = { locales: defineLocales('en', {}), locale: missing };
export default request;
