'use client';
import { createElement, type ReactElement, type ReactNode } from 'react';
import type { Translations } from '../locales.ts';
import { TranslationContext } from './context.ts';

export type TranslationProviderProps = {
  /** The result of `locales.load(locale)`. */
  readonly translations: Translations;
  readonly children: ReactNode;
};

/** Gives the components below it one language. */
export function TranslationProvider({
  translations,
  children,
}: TranslationProviderProps): ReactElement {
  return createElement(TranslationContext.Provider, { value: translations }, children);
}
