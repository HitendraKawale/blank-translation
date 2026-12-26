# blank-translation

## 0.1.0

### Minor Changes

- 76ea598: `check` is now `checkTranslation({ source, target, locale })` and returns `{ verdict, issues }`. `parse` is now `parseMessage`. Errors are `BlankTranslationError` with a `code`.
  
  Deeply nested model answers are rejected instead of overflowing the stack. A locale that the runtime does not know throws instead of silently using the machine's own plural rules.
