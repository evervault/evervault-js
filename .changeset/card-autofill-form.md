---
"@evervault/ui-components": patch
---

Card: put the card fields in a `<form>` so that Safari on iOS can autofill the card number, expiry date and CVC together from a saved card. The form never submits, and the layout of the Card does not change.
