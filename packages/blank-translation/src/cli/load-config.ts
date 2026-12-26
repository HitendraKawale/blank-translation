import { existsSync, readFileSync } from 'node:fs';
import { createRequire, registerHooks } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { BlankTranslation } from '../config.ts';

const DEFAULT_NAMES = ['ts', 'mts', 'js', 'mjs'].flatMap((end) => [
  `translation.${end}`,
  `src/translation.${end}`,
]);

/**
 * Imports the setup file, `translation.ts` by default, and returns the `blankTranslation(...)` it exports.
 * Node runs the file itself, so imports are resolved the way a bundler would first: see `resolveLikeTypeScript`.
 */
export async function loadConfig(
  root: string,
  file: string | undefined,
): Promise<BlankTranslation<string>> {
  const names = file ? [file] : DEFAULT_NAMES;
  const path = names.map((name) => resolve(root, name)).find((name) => existsSync(name));
  if (!path) throw new Error(`Could not find ${file ?? 'translation.ts or src/translation.ts'}.`);
  resolveLikeTypeScript(root);
  let exported: Record<string, unknown>;
  try {
    exported = await import(pathToFileURL(path).href);
  } catch (error) {
    throw new Error(`Could not load ${path}: ${explain(error)}`);
  }
  for (const value of Object.values(exported)) {
    if (typeof value === 'object' && value !== null && 'translateMessages' in value) {
      return value as BlankTranslation<string>;
    }
  }
  throw new Error(`${path} does not export blankTranslation({ ... }).`);
}

function explain(error: unknown): string {
  const { code, message } = error as { code?: string; message?: string };
  if (code === 'ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX') {
    return `${message}\nNode runs this file without a compiler, so it cannot contain syntax such as enum or namespace.`;
  }
  return message ?? String(error);
}

const EXTENSIONS = ['.ts', '.mts', '.js', '.mjs', '/index.ts', '/index.mts', '/index.js'];
let registered = false;

/**
 * Lets the setup file import `./model` without an extension, `./model.js` for `model.ts`, and aliases from
 * the `paths` of `tsconfig.json`, such as `@/lib/model`. Only files outside of node_modules get this help.
 */
export function resolveLikeTypeScript(root: string): void {
  if (registered) return;
  registered = true;
  const aliases = readPaths(root);
  registerHooks({
    resolve(specifier, context, nextResolve) {
      try {
        return nextResolve(specifier, context);
      } catch (error) {
        const { code } = error as { code?: string };
        const parent = context.parentURL;
        const missing = code === 'ERR_MODULE_NOT_FOUND' || code === 'ERR_UNSUPPORTED_DIR_IMPORT';
        if (!missing || !parent?.startsWith('file:') || parent.includes('/node_modules/'))
          throw error;
        for (const candidate of candidates(specifier, parent, aliases)) {
          try {
            return nextResolve(candidate, context);
          } catch {}
        }
        throw error;
      }
    },
  });
}

type Alias = { readonly prefix: string; readonly suffix: string; readonly targets: string[] };

function candidates(specifier: string, parent: string, aliases: readonly Alias[]): string[] {
  const bases: string[] = [];
  if (/^\.\.?\//.test(specifier)) bases.push(resolve(dirname(fileURLToPath(parent)), specifier));
  else if (specifier.startsWith('/')) bases.push(specifier);
  else {
    for (const { prefix, suffix, targets } of aliases) {
      if (!specifier.startsWith(prefix) || !specifier.endsWith(suffix)) continue;
      if (specifier.length < prefix.length + suffix.length) continue;
      const star = specifier.slice(prefix.length, specifier.length - suffix.length);
      for (const target of targets) bases.push(target.replace('*', star));
    }
  }
  return bases
    .flatMap((base) => [
      base,
      ...(/\.m?js$/.test(base) ? [base.replace(/js$/, 'ts')] : []),
      ...EXTENSIONS.map((end) => base + end),
    ])
    .map((path) => pathToFileURL(path).href);
}

/** The `paths` of `tsconfig.json`, following `extends`, as full paths. */
function readPaths(root: string): Alias[] {
  let paths: Record<string, string[]> | undefined;
  let pathsBase = root;
  let baseUrl: string | undefined;
  const seen = new Set<string>();
  const visit = (file: string) => {
    if (seen.has(file) || !existsSync(file)) return;
    seen.add(file);
    let config: { extends?: string | string[]; compilerOptions?: Record<string, unknown> };
    try {
      config = JSON.parse(stripJsonComments(readFileSync(file, 'utf8')));
    } catch {
      return;
    }
    // A parent comes first, so that the file's own options win.
    for (const parent of [config.extends ?? []].flat()) {
      const parentFile = parent.startsWith('.')
        ? resolve(dirname(file), parent.endsWith('.json') ? parent : `${parent}.json`)
        : resolvePackage(parent, file);
      if (parentFile) visit(parentFile);
    }
    const options = config.compilerOptions ?? {};
    if (typeof options.baseUrl === 'string') baseUrl = resolve(dirname(file), options.baseUrl);
    if (typeof options.paths === 'object' && options.paths !== null) {
      paths = options.paths as Record<string, string[]>;
      pathsBase = dirname(file);
    }
  };
  visit(resolve(root, 'tsconfig.json'));
  return Object.entries(paths ?? {}).map(([pattern, targets]) => {
    const [prefix = '', suffix = ''] = pattern.split('*');
    return {
      prefix,
      suffix: pattern.includes('*') ? suffix : '',
      targets: targets.map((target) => resolve(baseUrl ?? pathsBase, target)),
    };
  });
}

function resolvePackage(name: string, from: string): string | undefined {
  try {
    return createRequire(from).resolve(name);
  } catch {
    return undefined;
  }
}

/** tsconfig.json allows comments and trailing commas, which JSON.parse does not. */
export function stripJsonComments(text: string): string {
  return withoutTrailingCommas(withoutComments(text));
}

/**
 * Copies strings as they are. Outside of them, `drop(i)` says how many characters to leave out at `i`,
 * and 0 keeps the character.
 */
function scanJson(text: string, drop: (i: number) => number): string {
  let out = '';
  let i = 0;
  while (i < text.length) {
    if (text[i] === '"') {
      const start = i;
      for (i++; i < text.length && text[i] !== '"'; i++) if (text[i] === '\\') i++;
      out += text.slice(start, ++i);
      continue;
    }
    const dropped = drop(i);
    if (dropped === 0) out += text[i++];
    else i += dropped;
  }
  return out;
}

const withoutComments = (text: string): string =>
  scanJson(text, (i) => {
    if (text[i] !== '/') return 0;
    const close = text[i + 1] === '/' ? '\n' : text[i + 1] === '*' ? '*/' : null;
    if (close === null) return 0;
    const end = text.indexOf(close, i + 2);
    if (end === -1) return text.length - i;
    // A line comment keeps its line break.
    return close === '\n' ? end - i : end + 2 - i;
  });

const withoutTrailingCommas = (text: string): string =>
  scanJson(text, (i) => {
    if (text[i] !== ',') return 0;
    let j = i + 1;
    while (/\s/.test(text[j] ?? '')) j++;
    return text[j] === '}' || text[j] === ']' ? 1 : 0;
  });
