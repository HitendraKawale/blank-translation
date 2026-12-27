import { BlankTranslationError } from './errors.ts';
import {
  type Model,
  type SourceMessage,
  type TranslateOptions,
  type TranslateResult,
  translateMessages,
} from './translate.ts';

export type Config<Locale extends string> = {
  /** The language your code is written in. */
  readonly sourceLocale: NoInfer<Locale>;
  /** Every language of your app, including the source language, as BCP 47 tags. */
  readonly locales: readonly Locale[];
  /**
   * `aiSdk(...)` from `blank-translation/ai-sdk`, `localModel()` from `blank-translation/local`, or
   * your own function. Give a list to try them in order: `[localModel(), aiSdk('...')]` translates
   * what it can on this computer and sends the rest to the hosted model.
   */
  readonly model: Model | readonly Model[];
  /** Style rules for the model: tone, formality, words to keep in English. */
  readonly instructions?: string;
  /** Folder for the translation files. Default: `locales`. */
  readonly directory?: string;
  /** More folders with source code, such as a shared package: `['../../packages/ui/src']`. */
  readonly include?: readonly string[];
  /** Model calls at the same time, over all languages together. Lower it for a strict rate limit. Default: 6. */
  readonly concurrency?: number;
};

export type BlankTranslation<Locale extends string> = {
  readonly sourceLocale: Locale;
  readonly locales: readonly Locale[];
  readonly directory: string;
  readonly include: readonly string[];
  readonly model: Model | readonly Model[];
  readonly instructions?: string;
  readonly concurrency?: number;
  /** Translates messages from your source language and checks every answer. */
  translateMessages(input: {
    readonly to: Locale;
    readonly messages: readonly SourceMessage[];
    readonly onBatch?: TranslateOptions['onBatch'];
  }): Promise<TranslateResult[]>;
};

/** Your setup, in one typed place. Export it from `translation.ts`. */
export function blankTranslation<const Locale extends string>(
  config: Config<Locale>,
): BlankTranslation<Locale> {
  const { locales, model, instructions, directory = 'locales', include = [], concurrency } = config;
  const sourceLocale: Locale = config.sourceLocale;
  const fail = (why: string): never => {
    throw new BlankTranslationError('invalid-config', why);
  };
  if (!locales.includes(sourceLocale))
    fail(`locales must include the source locale "${sourceLocale}"`);
  if (new Set(locales).size !== locales.length) fail('locales has the same locale twice');
  const models: readonly unknown[] = Array.isArray(model) ? model : [model];
  if (models.length === 0 || models.some((m) => typeof m !== 'function'))
    fail('model must be a function, such as aiSdk("provider/model"), or a list of them');
  if (concurrency !== undefined && !(Number.isInteger(concurrency) && concurrency > 0))
    fail('concurrency must be a whole number above 0');
  for (const locale of locales) {
    let known = false;
    try {
      known = Intl.PluralRules.supportedLocalesOf(locale).length > 0;
    } catch {}
    if (!known)
      fail(`"${locale}" is not a locale this runtime knows. Use a BCP 47 tag such as "pt-BR"`);
  }
  return {
    sourceLocale,
    locales,
    directory,
    include,
    model,
    ...(instructions ? { instructions } : {}),
    ...(concurrency ? { concurrency } : {}),
    translateMessages: ({ to, messages, onBatch }) =>
      translateMessages({
        model,
        from: sourceLocale,
        to,
        messages,
        ...(instructions ? { instructions } : {}),
        ...(onBatch ? { onBatch } : {}),
      }),
  };
}
