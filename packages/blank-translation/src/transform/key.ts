import { createHash } from 'node:crypto';

/** Part of every key. Raising it makes every user translate again, so change it only when the format breaks. */
const VERSION = 1;

/** The name of a message in the locale files. The same text with another `context` gets another key. */
export function messageKey(source: string, context?: string): string {
  return createHash('sha256')
    .update(JSON.stringify([VERSION, source, context ?? null]))
    .digest('hex')
    .slice(0, 16);
}
