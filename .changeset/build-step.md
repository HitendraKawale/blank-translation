---
'blank-translation': minor
---

`vite build` and `next build` now translate new text with the local models of your setup file before they bundle, so a build ships with the new translations and needs no API key.

- It runs `blank-translation translate --local-only` as its own process, for up to 120 seconds. At the limit it stops the way Ctrl+C does: what is done is saved, and the build goes on.
- A build never calls a hosted model, and never fails because of translation. `blank-translation check` is the step that fails in CI.
- Without a local model in `model`, nothing changes.
- Change the limit with `translate: { timeLimit: 300 }`, or turn it off with `translate: false`, in the options of the Vite or Next.js plugin.
- `blank-translation translate --local-only` uses only the models that run on your computer.
