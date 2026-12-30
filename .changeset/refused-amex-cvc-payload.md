---
"@evervault/browser": patch
"@evervault/ui-components": patch
---

Leave a 3-digit American Express security code out of the Card's `change` payload when the Card does not allow it (`allow3DigitAmexCVC: false`, or `allow3digitamex="false"` on the CVC field). Before this change, the Card showed an error and set `isComplete` to `false`, but still sent the encrypted code in `card.cvc`. Now `card.cvc` is `null`, as it is for other invalid codes.
