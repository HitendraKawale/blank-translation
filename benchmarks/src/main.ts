import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { cpus, homedir, release, totalmem, type } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { localModel } from '../../packages/blank-translation/src/local.ts';
import { SUITES } from '../suites/index.ts';
import { LANGUAGES, type Language } from './case.ts';
import { runChecks } from './checks.ts';
import { loadReferences } from './references.ts';
import { type ResultFile, renderReport } from './report.ts';
import { runLanguage } from './runner.ts';

const ENGINES = ['nllb', 'opus-mt'] as const;
type Engine = (typeof ENGINES)[number];

const RESULTS = fileURLToPath(new URL('../results/', import.meta.url));

const USAGE = `Usage: pnpm bench [options]

Translates every suite and a sample of FLORES-200 and DGT sentences with the local models, then
writes results/<engine>/<language>.json and results/README.md. Each engine and language runs in its
own process, so load time and memory are measured from a clean start.

Options:
  --engine <nllb|opus-mt>  Engine to run. Repeat for several. Default: both.
  --lang <code>            Target language. Repeat for several. Default: ${LANGUAGES.join(', ')}.
  --suite <name>           Suite to run. Repeat for several. Default: all (${SUITES.map((s) => s.name).join(', ')}).
  --sample <n>             Reference sentences per set. Default: 50.
  --model-cache <dir>      Folder for the downloaded models. Default: the library's own.
  --data-cache <dir>       Folder for FLORES-200 and DGT. Default: blank-translation/bench in your cache folder.
  --report-only            Write results/README.md from the saved results, without translating.
  -h, --help               Show this text.

The first run downloads about 25 MB of FLORES-200, 6 MB of DGT, and each model it has not seen.`;

const { values } = parseArgs({
  options: {
    engine: { type: 'string', multiple: true },
    lang: { type: 'string', multiple: true },
    suite: { type: 'string', multiple: true },
    sample: { type: 'string', default: '50' },
    'model-cache': { type: 'string' },
    'data-cache': { type: 'string' },
    'report-only': { type: 'boolean', default: false },
    child: { type: 'boolean', default: false },
    help: { type: 'boolean', short: 'h', default: false },
  },
});

if (values.help) {
  console.log(USAGE);
  process.exit(0);
}

const engines = pick('--engine', values.engine, ENGINES);
const languages = pick('--lang', values.lang, LANGUAGES);
const suites = values.suite
  ? values.suite.map((name) => {
      const suite = SUITES.find((s) => s.name === name);
      if (!suite) fail(`unknown suite "${name}". Known: ${SUITES.map((s) => s.name).join(', ')}`);
      return suite;
    })
  : SUITES;
const sample = Number(values.sample);
if (!Number.isInteger(sample) || sample < 0)
  fail(`--sample must be a whole number, not "${values.sample}"`);
const modelCache = values['model-cache'] ?? join(cacheBase(), 'blank-translation', 'models');
const dataCache = values['data-cache'] ?? join(cacheBase(), 'blank-translation', 'bench');

if (values.child) {
  const [engine] = engines;
  const [language] = languages;
  if (!engine || !language || engines.length > 1 || languages.length > 1) {
    fail('--child runs exactly one --engine and one --lang');
  }
  await child(engine, language);
} else {
  if (!values['report-only']) await parent();
  await writeReport();
}

/** Runs one child process per engine and language, one after another. */
async function parent() {
  const forwarded = [
    '--sample',
    String(sample),
    '--model-cache',
    modelCache,
    '--data-cache',
    dataCache,
    ...(values.suite ?? []).flatMap((name) => ['--suite', name]),
  ];
  for (const engine of engines) {
    for (const language of languages) {
      const args = [
        fileURLToPath(import.meta.url),
        '--child',
        '--engine',
        engine,
        '--lang',
        language,
        ...forwarded,
      ];
      const code = await new Promise<number | null>((resolve, reject) => {
        const worker = spawn(process.execPath, args, { stdio: 'inherit' });
        worker.on('error', reject);
        worker.on('exit', resolve);
      });
      if (code !== 0)
        console.error(`${engine} ${language}: the run stopped with exit code ${code}`);
    }
  }
}

/** Translates everything for one engine and language and saves the result file. */
async function child(engine: Engine, language: Language) {
  const log = (message: string) => process.stderr.write(`${engine} ${language}: ${message}\n`);
  const model = localModel({ engine, cacheDir: modelCache, onNotice: log });
  const name = modelName(engine, language);
  const base = {
    engine,
    model: name,
    language,
    date: new Date().toISOString().slice(0, 10),
    machine: machine(),
    sample,
  };
  let file: ResultFile;
  try {
    log('loading reference sentences');
    const references = sample ? await loadReferences(language, sample, dataCache) : [];
    const cases = suites.reduce((n, s) => n + s.cases.length, 0);
    const sentences = references.reduce((n, r) => n + r.pairs.length, 0);
    log(`translating ${cases} cases and ${sentences} reference sentences`);
    // The first call loads the model, and fails here when Opus-MT has none for this language.
    const run = await runLanguage({ language, model, suites, references });
    const modelMB = await folderMB(join(modelCache, name));
    file = {
      ...base,
      ...(modelMB === undefined ? {} : { modelMB }),
      peakMemoryMB: Math.round(process.resourceUsage().maxRSS / 1024),
      run,
    };
    log(
      `done in ${Math.round(run.suites.wallSeconds + run.references.reduce((s, r) => s + r.usage.wallSeconds, 0))} s`,
    );
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    log(`no result: ${reason}`);
    file = { ...base, unavailable: firstLine(reason) };
  }
  const folder = join(RESULTS, engine);
  await mkdir(folder, { recursive: true });
  await writeFile(join(folder, `${language}.json`), `${JSON.stringify(file, null, 2)}\n`);
}

async function writeReport() {
  const files: ResultFile[] = [];
  for (const engine of ENGINES) {
    const folder = join(RESULTS, engine);
    if (!existsSync(folder)) continue;
    for (const name of (await readdir(folder)).filter((n) => n.endsWith('.json'))) {
      files.push(recheck(JSON.parse(await readFile(join(folder, name), 'utf8'))));
    }
  }
  if (!files.length) fail('no results to report. Run pnpm bench first.');
  await writeFile(join(RESULTS, 'README.md'), renderReport(files));
  console.log(`Wrote ${join(RESULTS, 'README.md')} from ${files.length} result files.`);
}

/**
 * Runs the current checks on the saved translations, so a corrected check does not need the models
 * again. A case that is no longer in the suites keeps the checks it was saved with.
 */
function recheck(file: ResultFile): ResultFile {
  if (!file.run) return file;
  const cases = file.run.cases.map((c) => {
    const found = SUITES.find((s) => s.name === c.suite)?.cases.find((k) => k.id === c.id);
    if (!found || c.target === undefined) return c;
    return { ...c, checks: runChecks(found.checks ?? [], found.source, c.target, file.language) };
  });
  return { ...file, run: { ...file.run, cases } };
}

/** The model the library loads for an engine and language. Keep in step with local.ts. */
function modelName(engine: Engine, language: Language): string {
  if (engine === 'nllb') return 'Xenova/nllb-200-distilled-600M';
  return `Xenova/opus-mt-en-${language === 'ja' ? 'jap' : language}`;
}

function machine(): string {
  const cores = cpus();
  return `${cores[0]?.model ?? 'unknown CPU'}, ${cores.length} cores, ${Math.round(totalmem() / 2 ** 30)} GB, ${type()} ${release()}, Node ${process.versions.node}`;
}

async function folderMB(folder: string): Promise<number | undefined> {
  if (!existsSync(folder)) return undefined;
  let bytes = 0;
  for (const entry of await readdir(folder, { recursive: true, withFileTypes: true })) {
    if (entry.isFile()) bytes += (await stat(join(entry.parentPath, entry.name))).size;
  }
  return Math.round(bytes / 2 ** 20);
}

function cacheBase(): string {
  if (process.env.XDG_CACHE_HOME) return process.env.XDG_CACHE_HOME;
  if (process.platform === 'win32') {
    return process.env.LOCALAPPDATA ?? join(homedir(), 'AppData', 'Local');
  }
  return process.platform === 'darwin'
    ? join(homedir(), 'Library', 'Caches')
    : join(homedir(), '.cache');
}

function pick<T extends string>(
  flag: string,
  given: string[] | undefined,
  known: readonly T[],
): T[] {
  if (!given) return [...known];
  const isKnown = (value: string): value is T => (known as readonly string[]).includes(value);
  const unknown = given.find((value) => !isKnown(value));
  if (unknown !== undefined) fail(`unknown ${flag} "${unknown}". Known: ${known.join(', ')}`);
  return given.filter(isKnown);
}

function firstLine(text: string): string {
  return text.split('\n')[0] ?? text;
}

function fail(message: string): never {
  console.error(`bench: ${message}`);
  process.exit(1);
}
