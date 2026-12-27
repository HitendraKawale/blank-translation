import { spawn } from 'node:child_process';
import { request as httpRequest, type IncomingMessage, type ServerResponse } from 'node:http';
import { fileURLToPath } from 'node:url';

import { EDITOR_PATH } from './editor-path.ts';

export { EDITOR_PATH };

export type EditorOptions = {
  /** Set to false to turn the in-app editor off. Default: on in development. */
  readonly editor?: boolean;
};

const running = new Map<string, Promise<string | null>>();

/**
 * Starts `blank-translation edit` for the app in `root`, once per process, and resolves to the address
 * that requests go to, with the token in the path. Resolves to null when the app has no setup file
 * or the editor cannot start: the app runs as before, only without the editor.
 */
export function startEditor(
  root: string,
  log: (line: string) => void,
  command?: readonly string[],
): Promise<string | null> {
  let started = running.get(root);
  if (!started) {
    started = launch(root, log, command);
    running.set(root, started);
  }
  return started;
}

function launch(root: string, log: (line: string) => void, command?: readonly string[]) {
  const [program = process.execPath, ...args] = command ?? [
    process.execPath,
    fileURLToPath(new URL('./cli.js', import.meta.url)),
    'edit',
    '--attached',
    '--port',
    '0',
  ];
  // The app's own port and portless name would otherwise reach the editor.
  const { PORT: _port, PORTLESS_URL: _url, ...env } = process.env;
  return new Promise<string | null>((resolve) => {
    const child = spawn(program, args, { cwd: root, env, stdio: ['pipe', 'pipe', 'pipe'] });
    let output = '';
    let done = false;
    const finish = (target: string | null) => {
      if (done) return;
      done = true;
      resolve(target);
    };
    child.stdout.setEncoding('utf8').on('data', (text: string) => {
      output += text;
      const found = /Editor: (http:\/\/[^/\s]+)\/#token=(\S+)/.exec(output);
      if (found) finish(`${found[1]}/${found[2]}`);
    });
    child.stderr.setEncoding('utf8').on('data', (text: string) => {
      output += text;
    });
    child.on('error', () => finish(null));
    child.on('close', (code) => {
      // Exit code 2 is a setup problem, such as no translation.ts yet. That is not worth a warning.
      if (!done && code !== 2) {
        const reason = output.trim().split('\n').at(-1) ?? `exit code ${code}`;
        log(`blank-translation  the editor did not start: ${reason}`);
      }
      finish(null);
    });
    // The child stops when this process ends, because its input closes.
    process.once('exit', () => child.kill());
  });
}

/** For the Vite dev server: passes `/__blank-translation/...` on to the editor. */
export function forward(target: string, request: IncomingMessage, response: ServerResponse): void {
  const path = (request.url ?? '/').slice(EDITOR_PATH.length) || '/';
  const outgoing = httpRequest(
    `${target}${path}`,
    { method: request.method, headers: request.headers },
    (answer) => {
      response.writeHead(answer.statusCode ?? 502, answer.headers);
      answer.pipe(response);
    },
  );
  outgoing.on('error', () => {
    response.writeHead(502, { 'content-type': 'application/json' });
    response.end(JSON.stringify({ message: 'The editor stopped. Restart the dev server.' }));
  });
  request.pipe(outgoing);
}
