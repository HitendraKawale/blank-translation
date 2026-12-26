# Contributing

```sh
pnpm install
pnpm check      # lint, types, tests and build: the same command CI runs
pnpm fix        # format and fix lint
pnpm changeset  # describe a change that users will notice
```

## Rules for the package

- **One package.** Each framework or database gets its own entry point, such as `blank-translation/react`. An app loads only what it imports.
- **No dependencies in the core.** Frameworks, databases and model SDKs are optional peer dependencies.
- **No Node-only code in the core.** It has to run in serverless functions, edge runtimes and browsers. `types: []` in the TypeScript config makes a Node global a type error.
- **ES modules only.**
- **Model output is untrusted input.** Bad output returns a result. It never throws, and it never runs without a limit.
- **Wrong use by a developer throws** a `BlankTranslationError` with a `code`.
- **Original code only.** Do not copy or adapt code from other translation products.
- **An entry point is added when it works**, not as an empty placeholder.
