---
"@evervault/browser": major
---

Add a `curve` option, and encrypt with P-384 when the option is not set. Before, the SDK always encrypted with P-256. Encrypted values made with P-384 have a different version segment, and their ephemeral key is 22 characters longer (66 base64 characters, not 44). To keep the earlier output, set `curve: "P-256"`: `new Evervault(teamId, appId, { curve: "P-256" })`. A `publicKey` now also sets the curve, from the length of the key. Values that you encrypted before still decrypt.
