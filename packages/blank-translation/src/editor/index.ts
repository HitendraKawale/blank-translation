'use client';
import { use, useEffect } from 'react';
import { TranslationContext } from '../react/context.ts';

/**
 * The editor in your app, for development: point at a text to edit its translation where it
 * appears, and see notes next to the texts that wait for a person. Put it inside the
 * TranslationProvider. It renders nothing in a production build.
 */
export function TranslationEditor(): null {
  const { locale, sourceLocale } = use(TranslationContext);
  useEffect(() => {
    if (!editing()) return;
    let stop: (() => void) | undefined;
    let cancelled = false;
    import('./overlay.ts').then(({ mountEditor }) => {
      if (!cancelled) stop = mountEditor({ locale, sourceLocale });
    });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [locale, sourceLocale]);
  return null;
}

// The plugins replace this exact text with "1" in development.
declare const process: { readonly env: Readonly<Record<string, string | undefined>> };

function editing(): boolean {
  try {
    return process.env.BLANK_TRANSLATION_EDITOR === '1';
  } catch {
    return false;
  }
}
