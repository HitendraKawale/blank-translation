# blank-translation

## 0.3.0

### Minor Changes

- f866a2c: Next.js: each page and script now contains only the messages it shows. Before, every page contained the whole language. In an app with 100 pages and 2,000 messages, one cached page went from 538 KB to 18 KB.
  
  If your translation files are not in `locales`, pass the folder to the plugin: `withBlankTranslation(config, { directory: 'translations' })`.
  
  `defineRequest` now uses `has` and `sourceLocale` of your `locales` and no longer calls `load`. Nothing changes if you pass the generated `locales`.

### Patch Changes

- f866a2c: Fix `next dev --webpack`, and webpack builds with source maps, which failed on every file with a message.

## 0.2.0

### Minor Changes

- d95b189: Translate a React app. Wrap text in `<T>`, run `npx blank-translation translate`, and commit the files in `locales/`.
  
  - `blankTranslation({ sourceLocale, locales, model })` is your setup. `aiSdk()` accepts any AI SDK model.
  - `<T>`, `<Plural>`, `<Select>` and `useT()` work in server and client components, with Next.js (Turbopack and webpack) and Vite.
  - `blank-translation check` fails in CI when a translation is missing or broken.
  - `checkTranslation` accepts a plural form without the number when the form is only for that number, such as Arabic "two". It rejects one when the form covers several numbers, such as Russian "one".

## 0.1.0

### Minor Changes

- 76ea598: `check` is now `checkTranslation({ source, target, locale })` and returns `{ verdict, issues }`. `parse` is now `parseMessage`. Errors are `BlankTranslationError` with a `code`.
  
  Deeply nested model answers are rejected instead of overflowing the stack. A locale that the runtime does not know throws instead of silently using the machine's own plural rules.
