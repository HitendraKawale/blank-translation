---
'blank-translation': minor
---

Translate on your own computer, with no API key, and send only the rest to a hosted model.

- `localModel()` from `blank-translation/local` runs a translation model on the CPU. It needs `@huggingface/transformers`, an optional peer dependency. The first run downloads the model to your cache folder, once.
- The default model is NLLB-200, for 200 languages. Its licence, CC-BY-NC 4.0, does not allow commercial use, and the command prints that each time it runs. `localModel({ engine: 'opus-mt' })` uses Opus-MT, licensed CC-BY 4.0, for fewer languages.
- `model` in the setup file takes a list: `[localModel(), aiSdk('...')]`. A text that the first model leaves out, gets rejected, or loses to an error goes to the next one, with the rejected answer and its reasons.
- `sentenceModel(translate)` makes a model from any translator that takes plain sentences. Each message is split into sentences, one per plural form and select case, with a number in place of each variable, and put back together.
- A local model gets one call at a time and no time limit, since the first call downloads the model.
- A model that cannot read the context (`usesContext: false`, set by `sentenceModel`) saves a label of one or two words for review, with the new issue code `no-context`.
- An answer more than five times as long as the source, and over 60 characters, is now rejected as `too-long`. Before, it waited for review.
