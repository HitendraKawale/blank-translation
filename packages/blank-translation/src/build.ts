import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export type BuildTranslation = {
  /** Seconds the build waits for new translations. Default: 120. */
  readonly timeLimit?: number;
};

type Options = BuildTranslation & {
  readonly root: string;
  readonly log: (line: string) => void;
  /** The program to run. Tests replace the command. */
  readonly command?: readonly string[];
};

/** What `translate --local-only` says without a local model. A build without one stays quiet. */
export const NO_LOCAL_MODEL =
  'No model in the setup file runs on this computer, so nothing was translated.';

// A Next.js build loads next.config again in its workers. They inherit this, and skip the run.
const STARTED = 'BLANK_TRANSLATION_BUILD';
const running = new Map<string, Promise<void>>();

/**
 * Translates new text with the local models of the setup file, before the bundler reads the locale
 * files. Runs `blank-translation translate --local-only` as its own process: the model stays out of
 * the bundler's memory, and the command saves each batch, so a stop at the time limit keeps what is
 * done. The build never fails because of it. `blank-translation check` is the step that fails in CI.
 */
export function translateInBuild(options: Options): Promise<void> {
  if (process.env[STARTED]) return Promise.resolve();
  let run = running.get(options.root);
  if (!run) {
    run = start(options);
    running.set(options.root, run);
  }
  return run;
}

function start({ root, log, timeLimit = 120, command }: Options): Promise<void> {
  const [program = process.execPath, ...args] = command ?? [
    process.execPath,
    fileURLToPath(new URL('./cli.js', import.meta.url)),
    'translate',
    '--local-only',
  ];
  return new Promise((resolve) => {
    const child = spawn(program, args, {
      cwd: root,
      env: { ...process.env, [STARTED]: '1' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    process.env[STARTED] = '1';
    const say = (text: string) => {
      for (const line of text.split('\n')) {
        if (line.trim() && line !== NO_LOCAL_MODEL) log(`blank-translation  ${line}`);
      }
    };
    child.stdout.setEncoding('utf8').on('data', say);
    child.stderr.setEncoding('utf8').on('data', say);

    let stopped = false;
    // Ctrl+C for the command: it saves what is done and exits with 130.
    const limit = setTimeout(() => {
      stopped = true;
      child.kill('SIGINT');
      setTimeout(() => child.kill('SIGKILL'), 10_000).unref();
    }, timeLimit * 1000);
    limit.unref();

    let finished = false;
    const finish = (code: number | null, error?: Error) => {
      if (finished) return;
      finished = true;
      clearTimeout(limit);
      if (error) say(`could not start: ${error.message}`);
      else if (stopped) {
        say(
          `Stopped after ${timeLimit} seconds. Texts without a translation show the source text. The next build continues, or run: npx blank-translation translate`,
        );
      } else if (code === 2) say('The build goes on without new translations.');
      resolve();
    };
    child.on('error', (error) => finish(null, error));
    child.on('close', (code) => finish(code));
  });
}
