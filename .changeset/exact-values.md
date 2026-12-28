---
'blank-translation': patch
---

The checker rejects a translation that changes an email address or a number that no translation writes in words, with the new issue code `value-lost`: four digits or more, such as an IBAN, an order number or a one-time code, or a decimal, such as a rate of 1.5%. The number may change its digits or grouping, so `10,000`, `10.000`, `1,00,000` and `١٠٬٠٠٠` are read the same way, and so are `1.5` and `1,5`, but a minus sign must stay. Each plural or select case is checked against the source cases a reader would see in its place. A link that is missing from a case waits for review.
