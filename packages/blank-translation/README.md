<a href="https://github.com/kiritocode1/blank-translation"><img alt="Blank Translation" src="https://raw.githubusercontent.com/kiritocode1/blank-translation/main/.github/assets/banner-dark.png"></a>

Translates your React app with a model you choose. Wrap text in `<T>`, run one command, and commit the translations. There is no account to create and no translation service to depend on.

```tsx
import { Plural, T } from 'blank-translation/react';

<T>
  Hello <b>{user.name}</b>, you have{' '}
  <a href="/inbox">
    <Plural value={count} one="# message" other="# messages" />
  </a>
  .
</T>;
```

```sh
npx blank-translation translate
```

- Works with Next.js and Vite, in server and client components
- Any AI SDK model, or your own function
- Every answer is checked for lost variables, elements and plural forms before it is saved
- Adds about 2.6 KB to the browser bundle

This is early. The API may still change, so pin the version you use.

[Quick start and documentation](https://github.com/kiritocode1/blank-translation#quick-start)
