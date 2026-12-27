# Contributing

```sh
pnpm install
pnpm check      # lint, types, tests and build
pnpm test:e2e   # both example apps in a browser. First: pnpm --filter e2e exec playwright install chromium
pnpm test:e2e:webpack  # the Next.js example again, built and served with webpack
pnpm fix        # format and fix lint
pnpm changeset  # describe a change that users will notice
```

## Rules for the package

- **One package.** Each framework or database gets its own entry point, such as `blank-translation/react`. An app loads only what it imports.
- **Nothing extra in the app.** Code that runs in an app has no dependencies. Only the bundler plugins and the command use a parser. Frameworks, databases and model SDKs are optional peer dependencies.
- **No Node-only code in the app.** It has to run in serverless functions, edge runtimes and browsers. `tsconfig.runtime.json` makes a Node global a type error there.
- **ES modules only.**
- **Model output is untrusted input.** Bad output returns a result. It never throws, and it never runs without a limit.
- **Wrong use by a developer throws** a `BlankTranslationError` with a `code`.
- **Message keys are stable.** Changing how a key is made means every user pays to translate again. A test protects it.
- **Original code only.** Do not copy or adapt code from other translation products.
- **An entry point is added when it works**, not as an empty placeholder.
