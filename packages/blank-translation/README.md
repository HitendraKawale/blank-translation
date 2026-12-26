<a href="https://github.com/kiritocode1/blank-translation"><img alt="Blank Translation" src="https://raw.githubusercontent.com/kiritocode1/blank-translation/main/.github/assets/banner-dark.png"></a>

Translate your app with your own model and your own database. This is early: the API will change, so please do not use it in production yet.

What exists today checks a model's translation before you save it.

```sh
npm install blank-translation
```

```ts
import { checkTranslation } from 'blank-translation';

checkTranslation({ source: 'Hi <x0>{name}</x0>', target: 'Hallo {name}', locale: 'de' });
// { verdict: 'reject', issues: [{ severity: 'reject', code: 'tag-lost', detail: 'x0' }] }
```

It proves that variables, tags and plural forms survived. It cannot prove that the meaning is right.

The message format and the plan are in the [full README](https://github.com/kiritocode1/blank-translation#readme).
