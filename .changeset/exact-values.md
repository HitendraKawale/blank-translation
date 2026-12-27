---
'blank-translation': patch
---

The checker rejects a translation that changes an email address or a number of four digits or more, such as an IBAN, an order number or a one-time code, with the new issue code `value-lost`. The number may change its digits or grouping, so `10,000`, `10.000` and `١٠٬٠٠٠` are the same. A link that is missing from the translation waits for review.
