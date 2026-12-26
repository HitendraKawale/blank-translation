#!/usr/bin/env node
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import type { BlankTranslation } from '../config.ts';
import { checkCommand, translateCommand } from './commands.ts';

const HELP = `Usage: blank-translation <command> [options]

Commands
  translate   Find new text in your code, translate it and save it in your locale files
  check       Fail when a translation is missing or broken. For CI. Calls no model.

Options
  --locale <locale>   Only this language. Can be repeated.
  --prune             With translate: delete translations of text that is no longer in the code
  --config <file>     Setup file. Default: translation.ts, also in src
  --help
`;

async function main(): Promise<number> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      locale: { type: 'string', multiple: true },
      prune: { type: 'boolean' },
      config: { type: 'string' },
      help: { type: 'boolean', short: 'h' },
    },
  });
  const [command, extra] = positionals;
  if (values.help || !command) {
    console.log(HELP);
    return values.help ? 0 : 1;
  }
  if (command !== 'translate' && command !== 'check') {
    console.error(`Unknown command "${command}".\n\n${HELP}`);
    return 1;
  }
  if (extra !== undefined) {
    console.error(`Unexpected "${extra}". Use --locale for a language.\n\n${HELP}`);
    return 1;
  }
  for (const file of ['.env.local', '.env']) if (existsSync(file)) process.loadEnvFile(file);
  const run = command === 'translate' ? translateCommand : checkCommand;
  const passed = await run({
    root: process.cwd(),
    config: await loadConfig(values.config),
    log: (line) => console.log(line),
    ...(values.locale ? { locales: values.locale } : {}),
    ...(values.prune ? { prune: true } : {}),
  });
  return passed ? 0 : 1;
}

async function loadConfig(file: string | undefined): Promise<BlankTranslation<string>> {
  const names = file
    ? [file]
    : ['ts', 'mts', 'js', 'mjs'].flatMap((end) => [`translation.${end}`, `src/translation.${end}`]);
  const path = names.map((name) => resolve(name)).find((name) => existsSync(name));
  if (!path) throw new Error(`Could not find ${file ?? 'translation.ts or src/translation.ts'}.`);
  const exported: Record<string, unknown> = await import(pathToFileURL(path).href);
  for (const value of Object.values(exported)) {
    if (typeof value === 'object' && value !== null && 'translateMessages' in value) {
      return value as BlankTranslation<string>;
    }
  }
  throw new Error(`${path} does not export blankTranslation({ ... }).`);
}

// A model call that never finishes would otherwise end the process as if everything had worked.
process.exitCode = 1;
let finished = false;
process.on('exit', () => {
  if (!finished) console.error('Stopped before the work was done. A model call never finished.');
});

main().then(
  (code) => {
    finished = true;
    process.exitCode = code;
  },
  (error: unknown) => {
    finished = true;
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  },
);
