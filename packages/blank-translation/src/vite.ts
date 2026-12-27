import { relative, resolve } from 'node:path';
import type { Logger, Plugin } from 'vite';
import { type BuildTranslation, translateInBuild } from './build.ts';
import { compactLocaleFile, normalizePath } from './locale-files.ts';
import { transform } from './transform/transform.ts';

export type VitePluginOptions = {
  /** Folder of the translation files. Default: `locales`. */
  readonly directory?: string;
  /**
   * Before `vite build`, translates new text with the local models of your setup file, such as
   * `localModel()`. It never calls a hosted model. `false` turns it off.
   */
  readonly translate?: false | BuildTranslation;
};

/** Makes `<T>` and `t()` work. Put it before the React plugin. */
export function blankTranslation({
  directory = 'locales',
  translate = {},
}: VitePluginOptions = {}): Plugin {
  let root = process.cwd();
  let building = false;
  let logger: Logger | undefined;
  return {
    name: 'blank-translation',
    enforce: 'pre',
    configResolved(config) {
      root = config.root;
      building = config.command === 'build';
      logger = config.logger;
    },
    // Before any file is read, so the bundle gets the new translations.
    async buildStart() {
      if (!building || translate === false) return;
      const log = (line: string) => (logger ? logger.info(line) : console.log(line));
      await translateInBuild({ root, log, ...translate });
    },
    transform(code, id) {
      const [path = id, query = ''] = id.split('?', 2);
      // The app asks for the file itself, such as `pl.json?raw`.
      if (/(^|&)(raw|url)(&|$)/.test(query)) return null;
      if (path.includes('/node_modules/')) return null;
      if (path.endsWith('.json')) {
        const folder = `${normalizePath(resolve(root, directory))}/`;
        return path.startsWith(folder) ? { code: compactLocaleFile(code, path), map: null } : null;
      }
      if (!/\.[cm]?[jt]sx?$/.test(path)) return null;
      const result = transform(code, normalizePath(relative(root, path)));
      if (!result) return null;
      for (const warning of result.warnings) this.warn(warning);
      return { code: result.code, map: result.map };
    },
  };
}
