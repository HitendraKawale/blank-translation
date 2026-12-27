---
'blank-translation': minor
---

The checker now rejects an answer that keeps the format but is not a translation. Small models give these answers often, and before, they were saved as `accepted`.

- `untranslated`: every word of the source is still in the answer. With most of the words still there, the answer waits for review.
- `wrong-script`: a Japanese answer with no Japanese letters, or a German one with Chinese letters in it. A name such as "Apple Pay" in Latin letters waits for review instead.
- `commentary`: a note such as "Here is the translation:", a mention of the translation, or quotes that the source does not have.
- `context-leaked`: four words in a row from the context the model saw.
- `repetition`: the same word three times in a row, or the same text four times in a row.

`checkTranslation` takes two new optional fields. `sourceLocale` allows a copy into the same language, such as from `en` to `en-GB`. `context` is what the model saw. The commands pass both.

`blank-translation check` can now fail on a locale file that passed before, when a translation in it is one of these cases.
