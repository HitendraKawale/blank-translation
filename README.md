<a href="https://www.npmjs.com/package/blank-translation">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/banner-dark.png">
    <img alt="Blank Translation" src=".github/assets/banner-light.png">
  </picture>
</a>

<br>

<p align="center">
  <a href="https://www.npmjs.com/package/blank-translation"><img alt="npm version" src="https://img.shields.io/npm/v/blank-translation?style=flat-square&label=npm&labelColor=0E0D0D&color=0E0D0D"></a>
  <a href="https://github.com/kiritocode1/blank-translation/actions/workflows/ci.yml"><img alt="CI status" src="https://img.shields.io/github/actions/workflow/status/kiritocode1/blank-translation/ci.yml?branch=main&style=flat-square&label=CI&labelColor=0E0D0D"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-0E0D0D?style=flat-square&labelColor=0E0D0D"></a>
</p>

Blank Translation is an open source TypeScript library for translating your app with your own model and your own database. It runs inside your app, so there is no account to create and no translation service to depend on.

> [!NOTE]
> This is early. The part that exists today checks a model's translation before you save it. The API will change, so please do not use it in production yet.

## Installation

```sh
npm install blank-translation
```

The examples below describe the `main` branch. Version 0.0.1 on npm still uses the older function names.

## Check a translation

A model can write a fluent sentence and still drop your link, rename a variable or forget a plural form. `checkTranslation` finds that before it reaches your users.

```ts
import { checkTranslation } from 'blank-translation';

const { verdict, issues } = checkTranslation({
  source: 'Hi <x0>{name}</x0>, you have {count, plural, one {# file} other {# files}}.',
  target: 'Hallo {name}, du hast {count, plural, one {# Datei} other {Dateien}}.',
  locale: 'de',
});

verdict; // 'reject'
issues;
// [
//   { severity: 'reject', code: 'tag-lost', detail: 'x0 when count=one' },
//   { severity: 'reject', code: 'variable-lost', detail: 'count when count=other' },
//   { severity: 'reject', code: 'tag-lost', detail: 'x0 when count=other' },
// ]
```

| Verdict  | What to do                                                     |
| -------- | -------------------------------------------------------------- |
| `accept` | Save it.                                                       |
| `review` | Save it as unapproved and show it to a person.                 |
| `reject` | Do not save it. Send `issues` back to the model and ask again. |

It knows which plural forms each language needs, so a Polish translation without its `few` form is rejected and a Japanese one without a plural is fine. It checks structure only. It cannot tell you whether the meaning is right.

## Message format

| Write                                           | For                                                                                  |
| ----------------------------------------------- | ------------------------------------------------------------------------------------ |
| `{name}`                                        | A variable                                                                           |
| `<x0>...</x0>`                                  | An element, such as a link. The number says which one, so a translation can move it. |
| `<x0/>`                                         | An element without content, such as a line break                                     |
| `{count, plural, one {# file} other {# files}}` | A plural. `#` is the number.                                                         |
| `{role, select, admin {Admin} other {Member}}`  | A choice between fixed values                                                        |
| `'{'`                                           | A character that would otherwise be special                                          |

`parseMessage` turns a message into a typed tree and throws a `BlankTranslationError` when it is malformed.

## What is next

- [x] Message format and translation checks
- [ ] `blankTranslation({ ... })`, one typed config for your locales, model and database
- [ ] React and Next.js
- [ ] Svelte and SvelteKit
- [ ] A command that translates new interface text and saves it in your repository
- [ ] Translation of user content, with a lock so that parallel serverless functions pay for each text once

## Contributing

`pnpm install`, then `pnpm check` runs everything that CI runs. The rules for the package are in [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
