import { createHash, randomUUID } from 'node:crypto';
import { link, readFile, realpath, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadLocaleFile } from '../locale-files.ts';
import type { LocaleEntry } from '../locales.ts';

/** Replaces the file in one step, so that a crash cannot leave half a file. */
export async function writeIfChanged(path: string, content: string): Promise<void> {
  const current = await readFile(path, 'utf8').catch(() => null);
  if (current === content) return;
  const temporary = `${path}.${randomUUID()}.tmp`;
  await writeFile(temporary, content);
  await rename(temporary, path);
}

/** One locale file. A person can edit it while the command runs, so every save starts from the file on disk. */
export class LocaleStore {
  readonly path: string;
  #saving: Promise<void> = Promise.resolve();

  constructor(path: string) {
    this.path = path;
  }

  read(): Promise<Record<string, LocaleEntry>> {
    return loadLocaleFile(this.path);
  }

  /** Adds entries. An entry that is already in the file always wins. */
  add(added: Readonly<Record<string, LocaleEntry>>): Promise<void> {
    return this.#change((entries) => ({ ...added, ...entries }));
  }

  /** Marks entries as approved, so that the app shows them. */
  accept(ids: readonly string[]): Promise<void> {
    const accepted = new Set(ids);
    return this.#change((entries) =>
      Object.fromEntries(
        Object.entries(entries).map(([id, entry]) => [
          id,
          accepted.has(id) ? { ...entry, state: 'accepted' as const } : entry,
        ]),
      ),
    );
  }

  remove(ids: readonly string[]): Promise<void> {
    const removed = new Set(ids);
    return this.#change((entries) =>
      Object.fromEntries(Object.entries(entries).filter(([id]) => !removed.has(id))),
    );
  }

  #change(
    change: (entries: Record<string, LocaleEntry>) => Record<string, LocaleEntry>,
  ): Promise<void> {
    const save = async () => {
      const entries = Object.entries(change(await this.read()));
      // Sorted by key, so that two branches rarely touch the same line.
      const sorted = Object.fromEntries(entries.sort(([a], [b]) => (a < b ? -1 : 1)));
      await writeIfChanged(this.path, `${JSON.stringify(sorted, null, 2)}\n`);
    };
    this.#saving = this.#saving.then(save);
    return this.#saving;
  }
}

/**
 * Where the lock of a locale folder lives. It is outside the folder, so that a killed run cannot leave a file
 * that gets committed. The real path makes two names for one folder share the lock.
 */
export async function lockPath(directory: string): Promise<string> {
  const real = await realpath(directory).catch(() => directory);
  const hash = createHash('sha256').update(real).digest('hex').slice(0, 16);
  return join(tmpdir(), `blank-translation-${hash}.lock`);
}

/** Runs one command that changes locale files at a time. Two `translate` runs would pay for the same text. */
export async function withLock<Result>(
  directory: string,
  run: () => Promise<Result>,
): Promise<Result> {
  const path = await lockPath(directory);
  await takeLock(path);
  try {
    return await run();
  } finally {
    await rm(path, { force: true });
  }
}

async function takeLock(path: string): Promise<void> {
  // The lock appears with the process number already in it, in one step. A lock created empty and
  // written after could be read in between, look abandoned, and be deleted by a second run.
  const ready = `${path}.${randomUUID()}`;
  await writeFile(ready, String(process.pid));
  try {
    await link(ready, path);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    const owner = Number(await readFile(path, 'utf8').catch(() => ''));
    if (isRunning(owner)) {
      throw new Error(
        `Another blank-translation command is changing these locale files (process ${owner}). If none is running, delete ${path}.`,
      );
    }
    // Left behind by a run that was killed.
    await rm(path, { force: true });
    await takeLock(path);
  } finally {
    await rm(ready, { force: true });
  }
}

function isRunning(pid: number): boolean {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'EPERM';
  }
}
