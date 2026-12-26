import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { checkTranslation } from '../check/check.ts';
import type { BlankTranslation } from '../config.ts';
import { loadLocaleFile } from '../locale-files.ts';
import type { LocaleEntry } from '../locales.ts';
import type { FoundMessage } from '../transform/transform.ts';
import type { TranslateResult } from '../translate.ts';
import { type Scan, scan } from './scan.ts';
import { LocaleStore, withLock, writeIfChanged } from './store.ts';

const PARALLEL_LOCALES = 4;

export type Log = (line: string) => void;
type Setup = BlankTranslation<string>;
export type CommandOptions = {
  readonly root: string;
  readonly config: Setup;
  readonly log: Log;
  /** Only these languages. */
  readonly locales?: readonly string[];
  /** Also delete translations whose source text is no longer in the code. */
  readonly prune?: boolean;
};

/** Translates what is new. Returns false when a text could not be translated. */
export async function translateCommand(options: CommandOptions): Promise<boolean> {
  const { root, config, log } = options;
  // Checked first, so that a wrong --locale changes nothing.
  const waiting = targetLocales(options);
  const { messages, warnings } = await scan(root, config.include);
  for (const warning of warnings) log(`warning  ${warning}`);
  const directory = join(root, config.directory);
  await mkdir(directory, { recursive: true });

  return withLock(directory, async () => {
    // The index imports the file of every language, so each one must exist, also with --locale.
    for (const locale of targetLocales({ config })) await storeFor(options, locale).add({});
    await writeIndex(directory, config);

    // A few languages at a time. Each one collects its lines, so that the output stays readable.
    let complete = true;
    const worker = async () => {
      for (let locale = waiting.shift(); locale; locale = waiting.shift()) {
        const lines: string[] = [];
        const done = await translateLocale(locale, messages, options, (line) => lines.push(line));
        complete &&= done;
        for (const line of lines) log(line);
      }
    };
    await Promise.all(Array.from({ length: PARALLEL_LOCALES }, worker));
    return complete;
  });
}

const storeFor = ({ root, config }: CommandOptions, locale: string): LocaleStore =>
  new LocaleStore(join(root, config.directory, `${locale}.json`));

async function translateLocale(
  locale: string,
  messages: Scan['messages'],
  options: CommandOptions,
  log: Log,
): Promise<boolean> {
  const { config, prune } = options;
  const store = storeFor(options, locale);
  let complete = true;
  const entries = await store.read();
  const missing = [...messages.values()].filter((message) => !Object.hasOwn(entries, message.id));
  const unused = Object.keys(entries).filter((id) => !messages.has(id));
  if (prune) await store.remove(unused);

  const results = await config.translateMessages({
    to: locale,
    messages: missing.map((m) => ({ id: m.id, source: m.source, context: describe(m) })),
    // Saved after each batch, so an interrupted run does not pay twice.
    onBatch(batch) {
      const added: Record<string, LocaleEntry> = {};
      for (const result of batch) {
        const source = messages.get(result.id)?.source;
        if (result.status === 'failed' || source === undefined) continue;
        added[result.id] = { source, target: result.target, state: result.status };
      }
      return store.add(added);
    },
  });
  const count = (status: TranslateResult['status']) =>
    results.filter((r) => r.status === status).length;
  const parts = [
    missing.length === 0 ? 'nothing new' : `${count('accepted')} translated`,
    ...(count('review') ? [`${count('review')} to review`] : []),
    ...(count('failed') ? [`${count('failed')} failed`] : []),
    ...(unused.length
      ? [`${unused.length} unused${prune ? ' and deleted' : ', delete with --prune'}`]
      : []),
  ];
  log(`${locale.padEnd(7)}  ${parts.join(', ')}`);
  for (const result of results) {
    const message = messages.get(result.id);
    if (result.status === 'accepted' || !message) continue;
    if (result.status === 'failed') complete = false;
    log(`  ${result.status.padEnd(7)}${message.places[0]}  ${message.source}`);
    if (result.status === 'failed') log(`         ${result.reason}`);
    for (const issue of result.issues) log(`         ${issue.code}: ${issue.detail}`);
  }
  return complete;
}

/** Fails when a language misses a text or a file has a broken translation. Calls no model. */
export async function checkCommand(options: CommandOptions): Promise<boolean> {
  const { root, config, log } = options;
  const { messages, warnings } = await scan(root, config.include);
  for (const warning of warnings) log(`warning  ${warning}`);
  let passed = true;
  for (const locale of targetLocales(options)) {
    const entries = await loadLocaleFile(join(root, config.directory, `${locale}.json`));
    let problems = 0;
    let waiting = 0;
    for (const message of messages.values()) {
      const entry = Object.hasOwn(entries, message.id) ? entries[message.id] : undefined;
      if (!entry) {
        problems++;
        log(`  missing  ${message.places[0]}  ${message.source}`);
        continue;
      }
      if (entry.state === 'review') waiting++;
      const { verdict, issues } = checkTranslation({
        source: message.source,
        target: entry.target,
        locale,
      });
      if (verdict !== 'reject') continue;
      problems++;
      log(`  broken   ${locale}.json "${message.id}"  ${entry.target}`);
      for (const issue of issues) log(`           ${issue.code}: ${issue.detail}`);
    }
    if (problems) passed = false;
    const review = waiting ? `, ${waiting} to review` : '';
    log(
      `${locale.padEnd(7)}  ${problems ? `${problems} problems` : `${messages.size} texts are fine`}${review}`,
    );
  }
  return passed;
}

function targetLocales({ config, locales }: Pick<CommandOptions, 'config' | 'locales'>): string[] {
  const targets = config.locales.filter((locale) => locale !== config.sourceLocale);
  if (!locales?.length) return targets;
  for (const locale of locales) {
    if (!targets.includes(locale))
      throw new Error(`"${locale}" is not one of: ${targets.join(', ')}`);
  }
  return targets.filter((locale) => locales.includes(locale));
}

/** What the model gets to know about a text besides the text. */
function describe({ context, elements, file }: FoundMessage): string {
  return [
    ...(context ? [context] : []),
    ...elements.map((name, index) => `x${index} is <${name}>`),
    `used in ${file}`,
  ].join('; ');
}

async function writeIndex(directory: string, { sourceLocale, locales }: Setup): Promise<void> {
  const loaders = locales
    .filter((locale) => locale !== sourceLocale)
    .map(
      (locale) =>
        `  ${/^\w+$/.test(locale) ? locale : `'${locale}'`}: () => import('./${locale}.json'),\n`,
    );
  await writeIfChanged(
    join(directory, 'index.ts'),
    `// Written by \`blank-translation translate\` from your setup file. Commit it, but do not edit it.
import { defineLocales } from 'blank-translation';

export const locales = defineLocales('${sourceLocale}', {
${loaders.join('')}});
`,
  );
}
