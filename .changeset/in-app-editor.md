---
'blank-translation': minor
---

Edit translations in your app while it runs. Add `<TranslationEditor />` from the new `blank-translation/editor` entry inside your provider.

- In development, a toolbar shows how many texts on the page need a person, and hand-drawn notes, drawn with neat-annotations, point at each one.
- Turn on edit mode and click a text to change its translation in a popover next to it, with a field per plural form and live checks. ⌘↵ approves it, the page shows the new words at once, and the arrows go to the next text to check.
- The Vite and Next.js plugins start `blank-translation edit` with the dev server, so it needs no setup. It listens on 127.0.0.1 only. In Next.js the page calls it there directly, because a rewrite would let other machines reach it; in Vite the dev server passes `/__blank-translation/*` on to it and refuses callers from other machines. The server also checks the host, a local origin and a token, and refuses writes that a page on another site could send.
- An editor save keeps fields a team added to an entry, such as a note.
- In development, each `<T>` renders inside a `<bt-t>` element with `display: contents`, which changes no layout, so the editor can find it. `editor: false` in the plugin options turns it all off.
