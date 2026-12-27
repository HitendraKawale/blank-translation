import { relative, resolve } from 'node:path';
import type { Logger, Plugin } from 'vite';
import { type BuildTranslation, translateInBuild } from './build.ts';
import { EDITOR_PATH, forward, isLoopback, startEditor } from './dev.ts';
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
  /** The in-app editor, `<TranslationEditor />` from `blank-translation/editor`. Default: on in `vite dev`. */
  readonly editor?: boolean;
};

/** Makes `<T>` and `t()` work. Put it before the React plugin. */
export function blankTranslation({
  directory = 'locales',
  translate = {},
  editor = true,
}: VitePluginOptions = {}): Plugin {
  let root = process.cwd();
  let building = false;
  let logger: Logger | undefined;
  return {
    name: 'blank-translation',
    enforce: 'pre',
    // In development, each <T> marks its words so the editor can find them on the page.
    config(_, { command }) {
      if (command !== 'serve' || !editor) return;
      return { define: { 'process.env.BLANK_TRANSLATION_EDITOR': JSON.stringify('1') } };
    },
    configureServer(server) {
      if (!editor) return;
      const target = startEditor(server.config.root, (line) => server.config.logger.warn(line));
      server.middlewares.use((request, response, next) => {
        if (!request.url?.startsWith(`${EDITOR_PATH}/`)) return next();
        // vite --host listens on the network. Only this computer may edit the translations.
        if (!isLoopback(request.socket.remoteAddress ?? '')) {
          response.writeHead(403, { 'content-type': 'application/json' });
          response.end(JSON.stringify({ message: 'Only this computer can use the editor.' }));
          return;
        }
        target.then((to) => (to ? forward(to, request, response) : next()));
      });
    },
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
