import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parse } from '@babel/parser';
import type * as t from '@babel/types';
import MagicString from 'magic-string';
import { blankTranslation } from '../config.ts';
import { type Log, prepareLocales, targetLocales } from './commands.ts';
import { withLock, writeIfChanged } from './store.ts';

export type InitOptions = {
  readonly root: string;
  readonly log: Log;
  /** The language the code is written in. */
  readonly sourceLocale: string;
  /** The languages to translate into. */
  readonly locales: readonly string[];
  readonly dryRun?: boolean;
};

type Framework = 'next' | 'vite';
/** `after` is null when the file is kept as it is. */
type FileChange = { readonly path: string; readonly after: string | null; readonly note?: string };

const CONFIG_ENDS = ['ts', 'mts', 'js', 'mjs'];

/**
 * Sets up a Next.js or Vite app: the setup file, the locale files, the request file and the bundler plugin.
 * Never replaces a file that exists. What it cannot change safely, it prints as a next step.
 */
export async function initCommand(options: InitOptions): Promise<boolean> {
  const { root, log, sourceLocale, dryRun } = options;
  if (options.locales.length === 0) {
    throw new Error(
      'Name the languages to translate into, such as: npx blank-translation init --locale pl --locale ja',
    );
  }
  const locales = [sourceLocale, ...options.locales.filter((locale) => locale !== sourceLocale)];
  // Checks the locales the same way the setup file will.
  const config = blankTranslation({ sourceLocale, locales, model: async () => ({}) });
  const manifest = await readPackage(root);
  const framework = detect(manifest);
  if (!framework) {
    throw new Error(
      'init sets up Next.js and Vite apps, and this package.json has neither. Write translation.ts yourself, as in the quick start of the README.',
    );
  }

  const changes: FileChange[] = [];
  const steps: string[] = [];
  const setupFile = CONFIG_ENDS.flatMap((end) => [
    `translation.${end}`,
    `src/translation.${end}`,
  ]).find((name) => existsSync(join(root, name)));
  changes.push(
    setupFile
      ? { path: setupFile, after: null }
      : { path: 'translation.ts', after: setupSource(sourceLocale, locales) },
  );

  if (framework === 'next') {
    const requestFile = ['translation.request.ts', 'src/translation.request.ts'].find((name) =>
      existsSync(join(root, name)),
    );
    const routed = ['app/[locale]', 'src/app/[locale]'].some((path) =>
      existsSync(join(root, path)),
    );
    changes.push(
      requestFile
        ? { path: requestFile, after: null }
        : { path: 'translation.request.ts', after: requestSource(routed) },
    );
    changes.push(await bundlerConfig(root, 'next', steps));
    const layout = [
      'app/[locale]/layout.tsx',
      'src/app/[locale]/layout.tsx',
      'app/layout.tsx',
      'src/app/layout.tsx',
    ].find((path) => existsSync(join(root, path)));
    const provided =
      layout && (await readFile(join(root, layout), 'utf8')).includes('TranslationProvider');
    if (!provided) {
      steps.push(
        `Wrap the content of <body> in ${layout ?? 'your root layout'}, so that client components get the language:\n` +
          `       import { TranslationProvider } from 'blank-translation/server';\n` +
          '       <body><TranslationProvider>{children}</TranslationProvider></body>',
      );
    }
  } else {
    changes.push(await bundlerConfig(root, 'vite', steps));
    steps.push(
      'Load a language and give it to your app:\n' +
        `       import { TranslationProvider } from 'blank-translation/react';\n` +
        `       import { locales } from './locales';\n` +
        `       const translations = await locales.load(navigator.language.split('-')[0]);\n` +
        '       <TranslationProvider translations={translations}><App /></TranslationProvider>',
    );
  }

  const installer = packageManager(root);
  const missing = ['blank-translation', 'ai'].filter((name) => !dependsOn(manifest, name));
  if (missing.length)
    steps.unshift(`Install ${missing.join(' and ')}: ${installer} ${missing.join(' ')}`);
  steps.push(
    'Put AI_GATEWAY_API_KEY in .env.local, or choose another model in translation.ts.',
    'Wrap text in <T> from blank-translation/react, then run: npx blank-translation translate',
  );

  const localeFiles = [
    ...targetLocales({ config }).map((locale) => `${config.directory}/${locale}.json`),
    `${config.directory}/index.ts`,
  ];
  const verb = (created: boolean) =>
    dryRun ? (created ? 'would create' : 'would update') : created ? 'created' : 'updated';
  for (const change of changes) {
    const exists = existsSync(join(root, change.path));
    if (change.after === null)
      log(`  kept     ${change.path}${change.note ? `  ${change.note}` : ''}`);
    else log(`  ${verb(!exists).padEnd(8)} ${change.path}`);
  }
  for (const path of localeFiles) {
    if (!existsSync(join(root, path))) log(`  ${verb(true).padEnd(8)} ${path}`);
  }

  if (!dryRun) {
    const directory = join(root, config.directory);
    await mkdir(directory, { recursive: true });
    // The same lock as translate, which writes the same locale files.
    await withLock(directory, async () => {
      for (const { path, after } of changes)
        if (after !== null) await writeIfChanged(join(root, path), after);
      await prepareLocales(root, config);
    });
  }

  log('');
  log('Next steps');
  for (const [index, step] of steps.entries()) log(`  ${index + 1}. ${step}`);
  if (dryRun) log('Dry run: no file was changed.');
  return true;
}

type Manifest = {
  readonly dependencies?: Record<string, string>;
  readonly devDependencies?: Record<string, string>;
};

async function readPackage(root: string): Promise<Manifest> {
  try {
    return JSON.parse(await readFile(join(root, 'package.json'), 'utf8')) as Manifest;
  } catch {
    throw new Error(
      `Could not read ${join(root, 'package.json')}. Run init in the folder of your app.`,
    );
  }
}

const dependsOn = (manifest: Manifest, name: string): boolean =>
  !!(manifest.dependencies?.[name] ?? manifest.devDependencies?.[name]);

const detect = (manifest: Manifest): Framework | null =>
  dependsOn(manifest, 'next') ? 'next' : dependsOn(manifest, 'vite') ? 'vite' : null;

function packageManager(root: string): string {
  if (existsSync(join(root, 'pnpm-lock.yaml'))) return 'pnpm add';
  if (existsSync(join(root, 'yarn.lock'))) return 'yarn add';
  if (existsSync(join(root, 'bun.lock')) || existsSync(join(root, 'bun.lockb'))) return 'bun add';
  return 'npm install';
}

/** Adds the plugin to the existing config, creates one for Next.js, or explains what to add. */
async function bundlerConfig(
  root: string,
  framework: Framework,
  steps: string[],
): Promise<FileChange> {
  const existing = CONFIG_ENDS.map((end) => `${framework}.config.${end}`).find((name) =>
    existsSync(join(root, name)),
  );
  if (!existing) {
    if (framework === 'next') return { path: 'next.config.ts', after: NEXT_CONFIG };
    steps.push(
      "Create vite.config.ts with the plugin before React: plugins: [blankTranslation(), react()], imported from 'blank-translation/vite'.",
    );
    return { path: 'vite.config.ts', after: null, note: 'not found' };
  }
  const code = await readFile(join(root, existing), 'utf8');
  const changed =
    framework === 'next' ? wrapNextConfig(code, existing) : addVitePlugin(code, existing);
  if (changed === code) return { path: existing, after: null, note: 'already uses the plugin' };
  if (changed !== null) return { path: existing, after: changed };
  steps.push(
    framework === 'next'
      ? `Wrap the config that ${existing} exports: export default withBlankTranslation(config), imported from 'blank-translation/next'.`
      : `Add blankTranslation() before react() in the plugins of ${existing}, imported from 'blank-translation/vite'.`,
  );
  return { path: existing, after: null, note: 'could not change it, see the next steps' };
}

const NEXT_CONFIG = `import { withBlankTranslation } from 'blank-translation/next';

export default withBlankTranslation({});
`;

/** `export default config` becomes `export default withBlankTranslation(config)`. Null when there is none. */
export function wrapNextConfig(code: string, file: string): string | null {
  if (code.includes('withBlankTranslation')) return code;
  const program = parseModule(code, file);
  if (!program) return null;
  const exported = program.body.find((node) => node.type === 'ExportDefaultDeclaration');
  const value = exported?.declaration;
  if (!value || value.type.endsWith('Declaration') || value.start == null || value.end == null)
    return null;
  const out = new MagicString(code);
  out.appendLeft(value.start, 'withBlankTranslation(');
  out.appendLeft(value.end, ')');
  addImport(out, program, "import { withBlankTranslation } from 'blank-translation/next';");
  return out.toString();
}

/** Puts `blankTranslation()` first in the `plugins` array, before the React plugin. Null when there is none. */
export function addVitePlugin(code: string, file: string): string | null {
  if (code.includes('blank-translation/vite')) return code;
  const program = parseModule(code, file);
  const plugins = program && findPlugins(program);
  if (!program || !plugins || plugins.start == null) return null;
  const out = new MagicString(code);
  const [first] = plugins.elements;
  if (first?.start != null) out.appendLeft(first.start, 'blankTranslation(), ');
  else out.appendLeft(plugins.start + 1, 'blankTranslation()');
  addImport(out, program, "import { blankTranslation } from 'blank-translation/vite';");
  return out.toString();
}

function findPlugins(node: t.Node): t.ArrayExpression | null {
  if (
    node.type === 'ObjectProperty' &&
    !node.computed &&
    ((node.key.type === 'Identifier' && node.key.name === 'plugins') ||
      (node.key.type === 'StringLiteral' && node.key.value === 'plugins')) &&
    node.value.type === 'ArrayExpression'
  ) {
    return node.value;
  }
  for (const [key, value] of Object.entries(node)) {
    if (key === 'loc' || key.endsWith('Comments')) continue;
    for (const child of Array.isArray(value) ? value : [value]) {
      if (typeof child === 'object' && child !== null && typeof child.type === 'string') {
        const found = findPlugins(child as t.Node);
        if (found) return found;
      }
    }
  }
  return null;
}

/** After the last import, or at the top. */
function addImport(out: MagicString, program: t.Program, line: string): void {
  const last = program.body.filter((node) => node.type === 'ImportDeclaration').at(-1);
  if (last?.end != null) out.appendLeft(last.end, `\n${line}`);
  else out.prepend(`${line}\n\n`);
}

function parseModule(code: string, file: string): t.Program | null {
  try {
    const plugins = file.endsWith('.ts') || file.endsWith('.mts') ? (['typescript'] as const) : [];
    return parse(code, { sourceType: 'module', plugins: [...plugins] }).program;
  } catch {
    return null;
  }
}

function setupSource(sourceLocale: string, locales: readonly string[]): string {
  return `import { blankTranslation } from 'blank-translation';
import { aiSdk } from 'blank-translation/ai-sdk';

export const bt = blankTranslation({
  sourceLocale: '${sourceLocale}',
  locales: [${locales.map((locale) => `'${locale}'`).join(', ')}],
  // Any AI SDK model. Through the AI Gateway, it needs AI_GATEWAY_API_KEY in .env.local.
  model: aiSdk('anthropic/claude-haiku-5-5'),
  // Style rules for the model, such as: 'Speak to the reader informally.'
  // instructions: '',
});
`;
}

function requestSource(routed: boolean): string {
  if (routed) {
    return `import { defineRequest } from 'blank-translation/server';
import { locale } from 'next/root-params';
import { locales } from './locales';

// The language comes from the [locale] folder of your routes.
export default defineRequest({ locales, locale });
`;
  }
  return `import { defineRequest } from 'blank-translation/server';
import { cookies } from 'next/headers';
import { locales } from './locales';

// The language comes from a cookie called "locale". A [locale] folder in your routes is faster, because
// Next.js can then build each page once per language. See "Page size in Next.js" in the README.
export default defineRequest({
  locales,
  locale: async () => (await cookies()).get('locale')?.value,
});
`;
}
