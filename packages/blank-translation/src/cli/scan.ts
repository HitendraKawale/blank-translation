import { readdir, readFile, realpath, stat } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { normalizePath } from '../locale-files.ts';
import { type FoundMessage, mayHaveMessages, transform } from '../transform/transform.ts';

/** Build output. Only skipped at the top, because `app/public/page.tsx` is a normal route. */
const OUTPUT = new Set(['dist', 'build', 'out', 'coverage', 'public']);

export type Scan = {
  /** One entry per key, with every place that uses it. */
  readonly messages: ReadonlyMap<string, FoundMessage & { readonly places: readonly string[] }>;
  readonly warnings: readonly string[];
};

/** Finds every message in the source files below `root` and in the extra folders. */
export async function scan(root: string, include: readonly string[] = []): Promise<Scan> {
  const messages = new Map<string, FoundMessage & { places: string[] }>();
  const warnings: string[] = [];
  const seen = new Set<string>();
  const files: string[] = [];
  for (const folder of [root, ...include.map((path) => resolve(root, path))]) {
    files.push(...(await sourceFiles(folder, OUTPUT, seen)));
  }
  for (const path of files) {
    const code = await readFile(path, 'utf8');
    if (!mayHaveMessages(code)) continue;
    const result = transform(code, normalizePath(relative(root, path)));
    if (!result) continue;
    warnings.push(...result.warnings);
    for (const message of result.messages) {
      const place = `${message.file}:${message.line}`;
      const known = messages.get(message.id);
      if (known) known.places.push(place);
      else messages.set(message.id, { ...message, places: [place] });
    }
  }
  return { messages, warnings };
}

/** `seen` holds real paths, so that a link to a parent folder does not run in circles. */
async function sourceFiles(
  directory: string,
  skipped: ReadonlySet<string>,
  seen: Set<string>,
): Promise<string[]> {
  const real = await realpath(directory);
  if (seen.has(real)) return [];
  seen.add(real);
  const files: string[] = [];
  const names = await readdir(directory);
  for (const name of names.sort()) {
    if (name.startsWith('.') || name === 'node_modules' || skipped.has(name)) continue;
    const path = join(directory, name);
    // Follows links. A broken link has no source code.
    const info = await stat(path).catch(() => null);
    if (info?.isDirectory()) files.push(...(await sourceFiles(path, new Set(), seen)));
    else if (info?.isFile() && isSource(name)) files.push(path);
  }
  return files;
}

const isSource = (name: string): boolean =>
  /\.[cm]?[jt]sx?$/.test(name) && !/\.(d|test|spec)\.[cm]?[jt]sx?$/.test(name);
