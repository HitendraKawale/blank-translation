#!/usr/bin/env node
import { existsSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { checkCommand, translateCommand } from './commands.ts';
import { initCommand } from './init.ts';
import { loadConfig } from './load-config.ts';
import { reviewCommand } from './review.ts';

const HELP = `Usage: blank-translation <command> [options]

Commands
  init        Set up a Next.js or Vite app: the setup file, the locale files and the plugin
  translate   Find new text in your code, translate it and save it in your locale files
  check       Fail when a translation is missing or broken. For CI. Calls no model.
  review      List the translations that wait for a person, and approve or reject them

Run blank-translation <command> --help for the options of a command.
`;

const COMMANDS = {
  init: `Usage: blank-translation init --locale <locale> [--locale <locale>] [options]

Writes translation.ts, the locale files and, for Next.js, translation.request.ts. Adds the plugin to
next.config or vite.config. A file that exists is never replaced.

Options
  --locale <locale>   A language to translate into, such as pl or pt-BR. Repeat it for more.
  --source <locale>   The language your code is written in. Default: en
  --dry-run           Show what would change, and change nothing
`,
  translate: `Usage: blank-translation translate [options]

Options
  --locale <locale>   Only this language. Repeat it for more.
  --prune             Also delete translations of text that is no longer in the code
  --dry-run           Show what would be translated or deleted. Calls no model and changes nothing.
  --config <file>     Setup file. Default: translation.ts, also in src
`,
  check: `Usage: blank-translation check [options]

Exits with an error when a text has no translation or a translation is broken. Calls no model.

Options
  --locale <locale>   Only this language. Repeat it for more.
  --config <file>     Setup file. Default: translation.ts, also in src
`,
  review: `Usage: blank-translation review [options]

Without options, lists every translation that waits for a person, with the reason.

Options
  --accept <key>      Approve a text, so that your app shows it. A start of the key is enough. "all" approves
                      every text that passes the checks. Repeat it for more.
  --reject <key>      Delete a translation, so that the next translate tries again. Repeat it for more.
  --locale <locale>   Only this language. Repeat it for more.
  --dry-run           Show what would change, and change nothing
  --config <file>     Setup file. Default: translation.ts, also in src
`,
} as const;

type Command = keyof typeof COMMANDS;
const isCommand = (name: string): name is Command => Object.hasOwn(COMMANDS, name);

async function main(): Promise<number> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      locale: { type: 'string', multiple: true },
      source: { type: 'string' },
      accept: { type: 'string', multiple: true },
      reject: { type: 'string', multiple: true },
      prune: { type: 'boolean' },
      'dry-run': { type: 'boolean' },
      config: { type: 'string' },
      help: { type: 'boolean', short: 'h' },
    },
  });
  const [command, extra] = positionals;
  if (!command) {
    console.log(HELP);
    return values.help ? 0 : 1;
  }
  if (!isCommand(command)) {
    console.error(`Unknown command "${command}".\n\n${HELP}`);
    return 1;
  }
  if (values.help) {
    console.log(COMMANDS[command]);
    return 0;
  }
  if (extra !== undefined) {
    console.error(`Unexpected "${extra}". Use --locale for a language.\n\n${COMMANDS[command]}`);
    return 1;
  }
  const allowed: Record<Command, readonly string[]> = {
    init: ['locale', 'source', 'dry-run'],
    translate: ['locale', 'prune', 'dry-run', 'config'],
    check: ['locale', 'config'],
    review: ['locale', 'accept', 'reject', 'dry-run', 'config'],
  };
  const wrong = Object.keys(values).find((name) => !allowed[command].includes(name));
  if (wrong) {
    console.error(`${command} has no option --${wrong}.\n\n${COMMANDS[command]}`);
    return 1;
  }

  const root = process.cwd();
  const log = (line: string) => console.log(line);
  const dryRun = values['dry-run'] === true;
  if (command === 'init') {
    return (await initCommand({
      root,
      log,
      sourceLocale: values.source ?? 'en',
      locales: values.locale ?? [],
      dryRun,
    }))
      ? 0
      : 1;
  }

  for (const file of ['.env.local', '.env']) if (existsSync(file)) process.loadEnvFile(file);
  const options = {
    root,
    config: await loadConfig(root, values.config),
    log,
    dryRun,
    ...(values.locale ? { locales: values.locale } : {}),
    ...(values.prune ? { prune: true } : {}),
  };
  const passed =
    command === 'translate'
      ? await translateCommand(options)
      : command === 'check'
        ? await checkCommand(options)
        : await reviewCommand({
            ...options,
            ...(values.accept ? { accept: values.accept } : {}),
            ...(values.reject ? { reject: values.reject } : {}),
          });
  return passed ? 0 : 1;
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
