---
'blank-translation': patch
---

Fixes from review in `init`, `review`, the setup file and the lock.

- `init` writes a request file that reads `next/root-params` only on Next.js 16.3 or later, and only when the root layout is inside `[locale]`. Otherwise it reads a cookie and says so.
- `init` keeps an existing setup file's languages, instead of writing a locale index from `--locale` that disagrees with it.
- `init` checks that the plugin is applied, not that its name appears in the file, and adds `blankTranslation()` to the exported Vite config's own `plugins`, not to a nested one such as `css.postcss.plugins`.
- The setup file resolves `paths` aliases the way TypeScript does: an alias before an installed package of the same name, an exact key only for itself, and the longest wildcard prefix first. `#name` aliases work without an `imports` field.
- `review` refuses an empty key, which would have matched every text, and approves or rejects only an entry that nobody changed since it was checked.
- The lock lives in your home folder, so two commands with different `TMPDIR` values meet. Removing a lock left by a killed run is safe when two runs find it at once: the protocol is model-checked with tla-ts in `models/lock.tla.ts`.
- A failed write no longer stops every later save to the same locale file.
- The plugin no longer mistakes a loop or catch variable, a new value for `props.t`, or a local type with the same name for a translator.
