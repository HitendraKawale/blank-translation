---
"blank-translation": minor
---

Translate a React app. Wrap text in `<T>`, run `npx blank-translation translate`, and commit the files in `locales/`.

- `blankTranslation({ sourceLocale, locales, model })` is your setup. `aiSdk()` accepts any AI SDK model.
- `<T>`, `<Plural>`, `<Select>` and `useT()` work in server and client components, with Next.js (Turbopack and webpack) and Vite.
- `blank-translation check` fails in CI when a translation is missing or broken.
- `checkTranslation` accepts a plural form without the number when the form is only for that number, such as Arabic "two". It rejects one when the form covers several numbers, such as Russian "one".
