---
'blank-translation': minor
---

`terms` in the setup file lists words that must be translated one way, such as `{ withdraw: { de: 'widerruf' } }`. A hosted model gets the words in its prompt. A translation without the word goes back to the model or to the next model in the list, and when none gets it right, the last answer waits for review with the issue `term-missing`. A text without the word cannot be approved, and `check` fails on an accepted text without it.
