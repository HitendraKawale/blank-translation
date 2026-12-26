import { Runtime, Schema } from 'effect';
import { BlankTranslationError } from '../errors.ts';

// Every failure of a command is one of these. `message` is what the person sees, once, and the exit code
// says what kind of problem it was: 2 for something in the setup, 1 for everything else, 130 for Ctrl+C.

/** The setup cannot work: no setup file, a wrong option, an unknown locale, an app init cannot set up. */
export class SetupProblem extends Schema.TaggedError<SetupProblem>()('SetupProblem', {
  message: Schema.String,
}) {
  override readonly [Runtime.errorExitCode] = 2;
}

/** Another command is changing the same locale files. */
export class LockHeld extends Schema.TaggedError<LockHeld>()('LockHeld', {
  message: Schema.String,
}) {
  override readonly [Runtime.errorExitCode] = 2;
}

/** A locale file that is not valid JSON or not in the expected shape. Never overwritten. */
export class LocaleFileInvalid extends Schema.TaggedError<LocaleFileInvalid>()(
  'LocaleFileInvalid',
  { message: Schema.String },
) {
  override readonly [Runtime.errorExitCode] = 2;
}

/** Source code with text that the plugin cannot translate, such as text hidden in a condition. */
export class Untranslatable extends Schema.TaggedError<Untranslatable>()('Untranslatable', {
  message: Schema.String,
}) {
  override readonly [Runtime.errorExitCode] = 2;
}

/** Reading or writing a file failed for a reason outside the library, such as a full disk. */
export class FileFailed extends Schema.TaggedError<FileFailed>()('FileFailed', {
  message: Schema.String,
}) {}

export type CliError = SetupProblem | LockHeld | LocaleFileInvalid | Untranslatable | FileFailed;

const TAGS = new Set([
  'SetupProblem',
  'LockHeld',
  'LocaleFileInvalid',
  'Untranslatable',
  'FileFailed',
]);
export const isCliError = (error: unknown): error is CliError =>
  typeof error === 'object' && error !== null && TAGS.has((error as { _tag?: string })._tag ?? '');

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

/** A thrown `BlankTranslationError` keeps its meaning. Anything else is a file problem. */
export function fromThrown(error: unknown): CliError {
  if (isCliError(error)) return error;
  if (error instanceof BlankTranslationError) {
    const message = error.message;
    if (error.code === 'untranslatable') return new Untranslatable({ message });
    return new SetupProblem({ message });
  }
  return new FileFailed({ message: messageOf(error) });
}

/** For reading a locale file: any problem with its content is a `LocaleFileInvalid`. */
export function fromLocaleFile(error: unknown): LocaleFileInvalid | FileFailed {
  if (error instanceof LocaleFileInvalid || error instanceof FileFailed) return error;
  if (error instanceof BlankTranslationError)
    return new LocaleFileInvalid({ message: error.message });
  return new FileFailed({ message: messageOf(error) });
}
