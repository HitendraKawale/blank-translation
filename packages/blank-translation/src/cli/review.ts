import { join } from 'node:path';
import { checkTranslation, type Issue } from '../check/check.ts';
import type { LocaleEntry } from '../locales.ts';
import { type CommandOptions, storeFor, targetLocales } from './commands.ts';
import { withLock } from './store.ts';

export type ReviewOptions = CommandOptions & {
  /** Keys, unique starts of keys, or `all`. These are shown in the app from now on. */
  readonly accept?: readonly string[];
  /** Keys, unique starts of keys, or `all`. These are deleted, so the next `translate` tries again. */
  readonly reject?: readonly string[];
};

type Waiting = { readonly id: string; readonly entry: LocaleEntry; readonly issues: Issue[] };

/**
 * Lists the translations that wait for a person, or approves and rejects them. Changes nothing unless every
 * key matches, so a typo cannot half apply. Returns false when a key is wrong or cannot be approved.
 */
export async function reviewCommand(options: ReviewOptions): Promise<boolean> {
  const { root, config, log, accept = [], reject = [], dryRun } = options;
  const locales = targetLocales(options);
  const directory = join(root, config.directory);
  const run = async (): Promise<boolean> => {
    const waiting = new Map<string, Waiting[]>();
    for (const locale of locales) waiting.set(locale, await readWaiting(options, locale));

    if (accept.length === 0 && reject.length === 0) {
      list(waiting, log);
      return true;
    }

    const plan = new Map<string, { accepted: string[]; rejected: string[] }>();
    const problems: string[] = [];
    const lines: string[] = [];
    const claimed = new Map<string, 'accept' | 'reject'>();
    for (const [flag, keys] of [
      ['accept', accept],
      ['reject', reject],
    ] as const) {
      for (const key of keys) {
        const found = [...waiting].flatMap(([locale, list]) =>
          list
            .filter(({ id }) => key === 'all' || id.startsWith(key))
            .map((item) => ({ locale, ...item })),
        );
        if (key !== 'all' && found.length === 0) {
          problems.push(`"${key}" is not a key of a text to review`);
          continue;
        }
        const ids = new Set(found.map(({ id }) => id));
        if (key !== 'all' && ids.size > 1) {
          problems.push(`"${key}" starts ${ids.size} keys: ${[...ids].join(', ')}`);
          continue;
        }
        for (const { locale, id, entry, issues } of found) {
          const broken = issues.filter((issue) => issue.severity === 'reject');
          if (flag === 'accept' && broken.length) {
            const why = `${locale} "${id}" cannot be approved: ${broken.map((i) => `${i.code}: ${i.detail}`).join('; ')}. Fix the target in ${locale}.json or reject it.`;
            // "all" approves what it can. A key that names this text is a mistake.
            if (key === 'all') lines.push(`  skip     ${why}`);
            else problems.push(why);
            continue;
          }
          const earlier = claimed.get(`${locale} ${id}`);
          if (earlier === flag) continue;
          if (earlier) {
            problems.push(`${locale} "${id}" is both in --accept and in --reject`);
            continue;
          }
          claimed.set(`${locale} ${id}`, flag);
          const change = plan.get(locale) ?? { accepted: [], rejected: [] };
          plan.set(locale, change);
          (flag === 'accept' ? change.accepted : change.rejected).push(id);
          lines.push(
            `  ${flag === 'accept' ? 'approve' : 'reject '}  ${locale} "${id}"  ${entry.target}`,
          );
        }
      }
    }
    if (problems.length) {
      for (const problem of problems) log(`error  ${problem}`);
      log('Nothing was changed.');
      return false;
    }
    for (const line of lines) log(line);
    if (dryRun) {
      log('Dry run: no file was changed.');
      return true;
    }
    for (const [locale, { accepted, rejected }] of plan) {
      const store = storeFor(options, locale);
      await store.accept(accepted);
      await store.remove(rejected);
      const parts = [
        ...(accepted.length ? [`${accepted.length} approved`] : []),
        ...(rejected.length ? [`${rejected.length} rejected, translate again to retry`] : []),
      ];
      log(`${locale.padEnd(7)}  ${parts.join(', ')}`);
    }
    return true;
  };
  // Listing changes nothing, so it does not wait for a running translate.
  return accept.length || reject.length ? withLock(directory, run) : run();
}

async function readWaiting(options: ReviewOptions, locale: string): Promise<Waiting[]> {
  const entries = await storeFor(options, locale).read();
  return Object.entries(entries)
    .filter(([, entry]) => entry.state === 'review')
    .map(([id, entry]) => ({ id, entry, issues: issuesOf(entry, locale) }));
}

function issuesOf({ source, target }: LocaleEntry, locale: string): Issue[] {
  try {
    return [...checkTranslation({ source, target, locale }).issues];
  } catch (error) {
    return [{ severity: 'reject', code: 'malformed', detail: (error as Error).message }];
  }
}

function list(waiting: ReadonlyMap<string, readonly Waiting[]>, log: CommandOptions['log']): void {
  let total = 0;
  for (const [locale, items] of waiting) {
    total += items.length;
    log(`${locale.padEnd(7)}  ${items.length ? `${items.length} to review` : 'nothing to review'}`);
    for (const { id, entry, issues } of items) {
      log(`  "${id}"`);
      log(`    source  ${entry.source}`);
      log(`    target  ${entry.target}`);
      for (const issue of issues)
        log(`    ${issue.severity.padEnd(6)}  ${issue.code}: ${issue.detail}`);
    }
  }
  if (total) {
    log('Approve with --accept <key>, or delete with --reject <key> to translate again.');
    log('A key can be shortened to its first characters. "all" means every text in the list.');
  }
}
