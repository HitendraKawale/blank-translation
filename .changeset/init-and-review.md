---
'blank-translation': minor
---

New commands, and fewer ways for text to stay untranslated without a sign.

- `blank-translation init --locale pl` sets up a Next.js or Vite app. It writes `translation.ts`, the locale files and `translation.request.ts`, and adds the plugin to `next.config` or `vite.config`. It never replaces a file that exists.
- `blank-translation review` lists the translations that wait for a person, with the reason. `--accept <key>` approves one, `--reject <key>` deletes it so that `translate` tries again. Before, you changed `state` in the locale file by hand.
- `--dry-run` for `init`, `translate` and `review` shows what would change. `translate --dry-run` calls no model.
- The plugin now finds `t` in a component prop, such as `function Row({ t }: { t: Translate })`, and `props.t` when the type of `props` is in the same file. Before, these texts stayed in the source language.
- The setup file can import without a file extension, with `.js` for a `.ts` file, and through the `paths` of `tsconfig.json`. Before, the command failed with "Cannot find module".
- The lock that stops two runs at once is no longer a file in your `locales` folder, so a killed run cannot leave it there to be committed.
