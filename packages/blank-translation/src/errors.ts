export type ErrorCode = 'invalid-message' | 'unsupported-locale';

/** Every error this library throws on purpose. Branch on `code`, not on the message text. */
export class BlankTranslationError extends Error {
  override readonly name = 'BlankTranslationError';
  readonly code: ErrorCode;

  constructor(code: ErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}
