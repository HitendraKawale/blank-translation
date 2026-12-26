---
"blank-translation": minor
---

Next.js: each page and script now contains only the messages it shows. Before, every page contained the whole language. In an app with 100 pages and 2,000 messages, one cached page went from 538 KB to 18 KB.

If your translation files are not in `locales`, pass the folder to the plugin: `withBlankTranslation(config, { directory: 'translations' })`.

`defineRequest` now uses `has` and `sourceLocale` of your `locales` and no longer calls `load`. Nothing changes if you pass the generated `locales`.
