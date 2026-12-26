import { relative, resolve } from 'node:path';
import type { Plugin } from 'vite';
import { compactLocaleFile, normalizePath } from './locale-files.ts';
import { transform } from './transform/transform.ts';

export type VitePluginOptions = {
  /** Folder of the translation files. Default: `locales`. */
  readonly directory?: string;
};

/** Makes `<T>` and `t()` work. Put it before the React plugin. */
export function blankTranslation({ directory = 'locales' }: VitePluginOptions = {}): Plugin {
  let root = process.cwd();
  return {
    name: 'blank-translation',
    enforce: 'pre',
    configResolved(config) {
      root = config.root;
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
