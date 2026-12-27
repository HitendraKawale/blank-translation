---
'blank-translation': minor
---

Edit translations in your app while it runs. Add `<TranslationEditor />` from the new `blank-translation/editor` entry inside your provider.

- In development, a toolbar shows how many texts on the page need a person, and hand-drawn notes, drawn with neat-annotations, point at each one.
- Turn on edit mode and click a text to change its translation in a popover next to it, with a field per plural form and live checks. ⌘↵ approves it, the page shows the new words at once, and the arrows go to the next text to check.
- The Vite and Next.js plugins start `blank-translation edit` with the dev server and pass `/__blank-translation/*` on to it, so it needs no setup. Only this computer can use it: the server checks the host, the origin and a token, and refuses writes that a page on another site could send.
- In development, each `<T>` renders inside a `<bt-t>` element with `display: contents`, which changes no layout, so the editor can find it. `editor: false` in the plugin options turns it all off.
