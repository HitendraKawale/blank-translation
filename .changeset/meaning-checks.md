---
'blank-translation': minor
---

The checker now rejects an answer that keeps the format but is not a translation. Small models give these answers often, and before, they were saved as `accepted`.

- `untranslated`: every word of the source is still in the answer, for a phrase of at least three words with a word in small letters. With 80% or more of the distinct words still there, the answer waits for review. A shorter exact copy, such as "Save all", gets `unchanged` and waits for review. Links do not count as words.
- `wrong-script`: a Japanese answer with no Japanese letters, or a German one with Chinese letters in it. A name such as "Apple Pay" in Latin letters waits for review instead.
- `commentary`: a note such as "Here is the translation:", a mention of the translation, or quotes that the source does not have. A single word such as German "Note" waits for review instead, because it can be the real translation.
- `context-leaked`: four words in a row from the context the model saw.
- `repetition`: the same word three times in a row, or the same text four times in a row, never across a variable.

Each check runs on every plural and select case against the source sentence of the same case, so a translated case cannot hide one left in English. `review` passes the context too, so it refuses to approve what `check` would reject.

`checkTranslation` takes two new optional fields. `sourceLocale` allows a copy into the same language, such as from `en` to `en-GB`. `context` is what the model saw. The commands pass both.

`blank-translation check` can now fail on a locale file that passed before, when a translation in it is one of these cases.
