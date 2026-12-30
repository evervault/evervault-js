---
"@evervault/browser": minor
"@evervault/react": minor
---

The cardholder name no longer takes `autoProgress`. It has no fixed length, so it never moved focus on; `<ev-card-holder>` now ignores the `autoprogress` attribute and React's `Card.Holder` no longer types the `autoProgress` prop, as React Native's `Card.Holder` already did. Backspace in an empty cardholder name follows the card's own `autoProgress`.
