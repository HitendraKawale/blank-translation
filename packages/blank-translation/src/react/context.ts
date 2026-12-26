import { type Context, createContext } from 'react';
import type { Translations } from '../locales.ts';

export const SOURCE_ONLY: Translations = { locale: 'en', sourceLocale: 'en', messages: {} };
export const TranslationContext: Context<Translations> = createContext(SOURCE_ONLY);
