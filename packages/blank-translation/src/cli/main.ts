#!/usr/bin/env node
import { existsSync } from 'node:fs';
import { Effect } from 'effect';
import { type Command, parseCommand, type Values } from './args.ts';
import { check, translate } from './commands.ts';
import { edit } from './edit.ts';
import { SetupProblem } from './errors.ts';
import { init } from './init.ts';
import { review } from './review.ts';
import { runCommand } from './run.ts';
import { diskLayer, SetupLoader } from './services.ts';

/** The command as one Effect program, with the setup loaded first for every command except init. */
function program(command: Command, values: Values) {
  const root = process.cwd();
  const dryRun = values['dry-run'] === true;
  if (command === 'init') {
    return init({
      root,
      sourceLocale: values.source ?? 'en',
      locales: values.locale ?? [],
      dryRun,
    });
  }
  return Effect.gen(function* () {
    for (const file of ['.env.local', '.env']) if (existsSync(file)) process.loadEnvFile(file);
    const config = yield* (yield* SetupLoader).load(root, values.config);
    const input = {
      root,
      config,
      dryRun,
      ...(values.locale ? { locales: values.locale } : {}),
      ...(values.prune ? { prune: true } : {}),
      ...(values['local-only'] ? { localOnly: true } : {}),
    };
    if (command === 'translate') {
      return yield* translate(input).pipe(
        Effect.onInterrupt(() =>
          Effect.sync(() =>
            console.log(
              'Stopped. The translations saved so far are kept. Run translate again to continue.',
            ),
          ),
        ),
      );
    }
    if (command === 'check') return yield* check(input);
    if (command === 'edit') {
      // PORT is how tools such as portless give a server its port.
      const given = values.port ?? process.env.PORT;
      const port = given === undefined ? undefined : Number(given);
      if (port !== undefined && !(Number.isInteger(port) && port >= 0 && port < 65536)) {
        return yield* new SetupProblem({
          message: `--port must be a number from 0 to 65535, not "${given}"`,
        });
      }
      if (values.attached) {
        // The dev server that started it keeps its input open, and closes it on exit, also on a crash.
        process.stdin.on('end', () => process.kill(process.pid, 'SIGTERM'));
        process.stdin.resume();
      }
      return yield* edit({ ...input, ...(port === undefined ? {} : { port }) });
    }
    return yield* review({
      ...input,
      ...(values.accept ? { accept: values.accept } : {}),
      ...(values.reject ? { reject: values.reject } : {}),
    });
  });
}

const parsed = parseCommand(process.argv.slice(2));
if (parsed.kind === 'answer') {
  (parsed.stderr ? console.error : console.log)(parsed.text);
  process.exitCode = parsed.code;
} else {
  runCommand(program(parsed.command, parsed.values).pipe(Effect.provide(diskLayer(null)))).then(
    (code) => {
      process.exitCode = code;
    },
  );
}
