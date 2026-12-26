import { relative } from 'node:path';
import { BlankTranslationError } from './errors.ts';
import { normalizePath } from './locale-files.ts';
import { transform } from './transform/transform.ts';

/** The part of the webpack loader API that Turbopack also has. */
type LoaderContext = {
  readonly resourcePath: string;
  readonly rootContext?: string;
  getOptions?(): { readonly missingRequestFile?: string };
  callback(error: Error | null, code?: string, map?: string): void;
  emitWarning?(warning: Error): void;
};

export default function loader(this: LoaderContext, code: string): void {
  try {
    const missing = this.getOptions?.().missingRequestFile;
    if (missing && code.includes('blank-translation/server')) {
      throw new BlankTranslationError('missing-request-file', missing);
    }
    const file = normalizePath(relative(this.rootContext ?? process.cwd(), this.resourcePath));
    const result = transform(code, file);
    if (!result) {
      this.callback(null, code);
      return;
    }
    for (const warning of result.warnings) this.emitWarning?.(new Error(warning));
    this.callback(null, result.code, result.map.toString());
  } catch (error) {
    this.callback(error as Error);
  }
}
