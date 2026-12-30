# @evervault/browser

## 2.74.1

### Patch Changes

- db0c9a7: Leave a 3-digit American Express security code out of the Card's `change` payload when the Card does not allow it (`allow3DigitAmexCVC: false`, or `allow3digitamex="false"` on the CVC field). Before this change, the Card showed an error and set `isComplete` to `false`, but still sent the encrypted code in `card.cvc`. Now `card.cvc` is `null`, as it is for other invalid codes.

## 2.74.0

### Minor Changes

- a5950ac: Add a `threeDSProfiling` option to the Card: `ui.card({ threeDSProfiling: true })`, the `threedsprofiling` attribute on `<ev-card>`, and the `threeDSProfiling` prop on the React `<Card>`. With the option, the Card profiles the browser for 3D Secure when the shopper enters a valid card number. It collects the browser details and runs the card issuer's 3DS Method in a hidden frame. It then sends `threeDSProfilingId` in a `change` event. Pass this ID as the `profilingId` query parameter when you create the 3DS session (`POST /payments/3ds-sessions?profilingId=...`), so the session can skip its own browser check. If profiling fails or is off for the app, `threeDSProfilingId` stays `null` and 3D Secure works as before.

## 2.73.1

### Patch Changes

- ef15132: 3D Secure: the overlay window now stays hidden while the session runs, and shows only when the issuer asks for a challenge, or after 1.5 seconds if no result has come back. A frictionless payment no longer shows a loading window. When the server reports success, the `success` event now fires straight away, and the outcome is reported in the background.

## 2.73.0

### Minor Changes

- 8f4e6f6: Add a `password` type to `<ev-field>`, `<Card.Field>` and the React Native `<Card.Field>`. The value is hidden as the shopper types and validated like a `text` field, so `minLength`, `maxLength` and `pattern` apply.

### Patch Changes

- 63d9237: Apple Pay web: fix "show() must be triggered by user activation" in Safari on slow connections. The button now fetches the merchant details when it mounts and opens the sheet on the click. `prepareTransaction` now runs after the sheet opens, and its amount and line items appear on the sheet when it resolves. A rejected `prepareTransaction` now fires the `error` event, and a second click while the sheet is open is ignored.

## 2.72.0

### Minor Changes

- 62905c3: Add a `borderType` option to Google Pay, passed to Google's [`buttonBorderType`](https://developers.google.com/pay/api/web/reference/request-objects#ButtonOptions). `"no_border"` removes the thin border Google draws around the button; `"default_border"` (the default) keeps it.

## 2.71.0

### Minor Changes

- 0533c8e: Emit an `unavailable` event from Google Pay when the button isn't shown because Google Pay can't be offered, so a merchant can render a fallback. It fires when `isReadyToPay` returns false or throws, when `existingPaymentMethodRequired` is set but Google reports no `paymentMethodPresent`, when the merchant lookup fails, when pay.js fails to load, or when the transaction is a disbursement.

  The iframe stays at the size passed to `mount` (`250px` by `45px` by default), so unmount it before rendering a fallback:

  ```js
  googlePay.on("unavailable", () => {
    googlePay.unmount();
    renderFallback();
  });
  ```

  `unavailable` means Google Pay can't be offered to this buyer. `error` covers payment failures and the frame failing to load.

## 2.70.0

### Minor Changes

- 2f26f25: Report an `<ev-card>`'s own field errors under `errors.fields` of its card payload, by name, as `"required"` or `"invalid"`.
- 3706f1b: Make the per-field card options name every field. `autoProgress` and `autoComplete` take `true`/`false` for every field or a map by field — `name`, `number`, `expiry`, `expiryMonth`, `expiryYear`, `cvc`, and `fields` for the customer's own fields, as one value or each by name — so `ui.card({ autoProgress: { number: true } })` moves on from the card number only. An expiry half takes its own key, then `expiry`. `translations.fields`, `validation.fields` and `defaultValues.fields` set the customer's fields by name. The existing shapes keep working unchanged.
- 2f26f25: Carry an `<ev-card>`'s own fields in its card payload as `fields`, encrypted and keyed by name. A card declaring none, and every `ui.card()`, reports `fields: {}`.
- 3706f1b: Give `<ev-card>` and its fields what `ui.card()` offers. Each setting sits on the element it is about, as an attribute and a property that always agree:

  - The card's `ready`, `error`, `complete`, `swipe`, `validate`, `focus`, `blur`, `keydown` and `keyup` events are dispatched on the element, carrying the same payload as `ui.card()`'s, as `event.detail`. Unlike `change`, they do not bubble: only listeners on the `<ev-card>` itself hear them, so page-wide focus and keyboard handlers never receive them.
  - `card.validate()` checks the fields; the result arrives as a `validate` event.
  - An attribute is its property's name in lower case, as in HTML: `card.acceptedBrands` is `acceptedbrands`, `cvc.allow3DigitAmex` is `allow3digitamex`. `<ev-card>` is mounted from `teamid` and `appid`.
  - On `<ev-card>`, the card-wide settings are `theme`, `colorscheme`, `icons`, `acceptedbrands` (space-separated), `autofocus`, and `autoprogress` and `autocomplete` for every field; `colorscheme` is read once, when the card mounts. Settings that are objects — a theme definition, a brand icon map, `translations`, `customBrands`, `defaultValues`, `validation` and `agentTools` — are properties only. `agentTools` is read when the card mounts.
  - The field elements (`<ev-card-holder>`, `<ev-card-number>`, `<ev-card-expiry>`, `<ev-card-expiry-month>`, `<ev-card-expiry-year>`, `<ev-card-cvc>`, `<ev-field>`) are custom elements whose attributes are also properties: `number.autoProgress = true` is `<ev-card-number autoprogress>`. They take `autoprogress` and `errormessage`; `<ev-card-number>` takes `unsupportedbrandmessage`, `<ev-card-cvc>` `redact`, `optional` and `allow3digitamex`, and `<ev-card-holder>` `pattern`, checked against the cardholder name as `<ev-field pattern>` is.
  - A field's own setting wins over the card's. The two are never copied into each other.
  - Settings changed together reach the card as one update, and a property set before the SDK loads is applied once the element upgrades.

- 779cba9: Configure a declared `<ev-card>` from its own attributes. `theme` names a built-in theme (`clean`, `material` or `minimal`) as an attribute, or takes a theme definition as a property; `clean` is the default. `colorscheme` takes the values `ui.card()` accepts and is read once, when the card mounts. `autoprogress` turns auto-advance on, and only `autoprogress="false"` turns it off. Changing `theme` or `autoprogress` on a live card applies to it.
- 3706f1b: Preload a declared `<ev-card>` hidden with the `preload` attribute or property, then show it with `card.show()`, as with `ui.card()`'s `preload()` and `show()`. `preload` is read once, when the card mounts. Calling `show()` before the card has mounted mounts it shown.
- 836b52f: Declare the expiry of an `<ev-card>` as two fields, `<ev-card-expiry-month>` and `<ev-card-expiry-year>`, placeable independently of each other, or as the one `<ev-card-expiry>` field as before. The two forms are exclusive within a card: declaring a month without a year, the reverse, or a half alongside the combined field is an error. The card logs it and refuses the tree rather than rendering a partial expiry; a card not yet mounted waits and mounts once the declaration is whole, and a live card keeps the tree it last rendered until then. Declaring other fields between the two halves is allowed but warned about once, since it is rarely meant.
- 2f26f25: Declare the customer's own fields inside `<ev-card>` with `<ev-field name="…">`, placed among the card fields, instead of a separate input styled to match. The card's `focus`, `blur`, `keydown` and `keyup` events name one as `{ field: "field", name }`, so its name can never be mistaken for a card field.

## 2.69.0

### Minor Changes

- aca478a: Rename `card.reveal()` to `card.show()`, and the `<Card>` ref method `reveal()` to `show()`. They display a card loaded with `preload`. The `reveal` names were released only days ago and are removed.
- 6b9e535: Add semantic theming to the `minimal`, `clean` and `material` presets: pass `primary`, `greyTone`, `roundness`, `font` or `selectors`, for example `clean({ primary: "#16a34a" })` or `clean(myTheme, { primary: "#16a34a" })`. Use `cssVar("--brand-color")`, exported from `@evervault/js`, to take a value from your page's `:root`.
- e3372bc: Render `<ev-card>` from the children it declares. `<ev-card-holder>`, `<ev-card-number>`, `<ev-card-expiry>` and `<ev-card-cvc>` declare the fields in the order written, and `<ev-row>` places the fields inside it side by side. Declaring nothing keeps the default card; declaring anything replaces it. An unsupported child is dropped with a warning naming it.

  Children added, removed, reordered or given new attributes after the card mounted are followed, with only the difference sent to the frame so the details already typed stay put. The tree the card currently holds is readable as `card.spec`.

## 2.68.1

### Patch Changes

- shared@1.1.26

## 2.68.0

### Minor Changes

- efec8c9: `card.values` is now read-only and is kept current by the card frame; assigning to it is no longer supported. Cards gain a `destroy()` method that releases every listener the card registered. After `destroy()` a card is inert: mounting, updating, subscribing or validating it logs an error and does nothing. Calling `validate()` again before the frame has answered replaces the earlier request, so one `validate` event fires. Updating the theme replaces the previous definition entirely, including anything it extended.
- 542ec66: Add the `<ev-card>` custom element, a card declared in HTML rather than mounted from `ui.card()`. Loading the SDK registers it; the element renders the default card (number above expiry and cvc) in its own closed shadow root and dispatches `change` as a `CustomEvent` whose `detail` is the card payload.

  `teamid` and `appid` on the element mount it as soon as it is connected. Without them, `evervault.ui.mount()` mounts every `<ev-card>` on the page with that client, skipping any that is already live. `card.mountCard(evervault)` mounts a single card with a given client. Removing the element from the DOM destroys the card and releases its listeners; reinserting it mounts a new one.

## 2.67.1

### Patch Changes

- 7b02525: Update the Playwright Docker image used in the release preview validation gate to v1.63.0-noble, fixing a version mismatch with the pinned @playwright/test version that was blocking the production release.

## 2.67.0

### Minor Changes

- 492dafa: Add opt-in `agentTools` option to the card component that registers white-labeled WebMCP tools inside the card iframe for reading form status, focusing a field, and entering a field value.

## 2.66.1

### Patch Changes

- 746aa0d: Wire up `EV_ERROR` handling for `Card`, `Pin`, `GooglePay`, `RevealText`, and `RevealCopyButton` so a failed component chunk load (introduced by ui-components' code-splitting) surfaces as their `error` event instead of failing silently. `RevealText` did not previously expose an `on()` method or any events; it now exposes `on("error", ...)`.

## 2.66.0

### Minor Changes

- 080335e: Add `card.preload(selector)` and `card.reveal()`, which separate booting the card iframe from showing it: `preload()` boots it hidden in its container, `reveal()` shows it later with no DOM move. Used in stepped payment experiences.

  Both are opt-in. `reveal()` without a prior `preload()` throws.

## 2.65.0

### Minor Changes

- 136bfa9: Fix `EncryptedApplePayData.billingContact`/`shippingContact` types to match the actual shape returned by Apple Pay on the web: address fields (`addressLines`, `administrativeArea`, `country`, `countryCode`, `locality`, `postalCode`, `subAdministrativeArea`, `subLocality`) are flat on the contact object, not nested under an `address` key. These fields were already sent by the browser but were not previously exposed on the `EncryptedApplePayData` type.

  Also removes an unused `buildAddressObject` helper (and its supporting `DisbursementContactDetails`/`DisbursementContactAddress` types) left over from a disbursement billing-contact flow that was replaced by the `requiredRecipientDetails` recipient-contact model.

- 3313a7d: Add a `fontFaces` option to the UI component theme so self-hosted brand fonts can be embedded as base64 data URLs. The iframe CSP only allows stylesheets and font files from Google Fonts, so a font hosted on a customer's own domain could not be loaded through the existing `fonts` option. Faces are validated before injection: the source must be a base64 data URL of type `font/woff2`, `font/woff`, `font/ttf` or `font/otf`, must have distinct, non-empty glyphs for digits 0-9, and invalid faces are dropped with a console error instead of being written into the stylesheet.

## 2.64.0

### Minor Changes

- 576b551: Surface Google Pay card enrichment (`funding`, `segment`, `country`, `currency`, `issuer`) on the `card` object in the `process()` payload. These fields were already sent by the backend but were not previously exposed on the `EncryptedGooglePayData` type.
- 3862642: Add Google Pay request config passthrough options: `checkoutOption`, `transactionId`, `totalPriceStatus`, `allowPrepaidCards`, `allowCreditCards`, `softwareInfo`, `assuranceDetailsRequired` (surfaced as `assuranceDetails` on the `process()` payload), `existingPaymentMethodRequired`, and `prefetchPaymentData`. Also adds `category` to `TransactionLineItem` for Google Pay's `displayItems[].type`.
- a489008: Add Google Pay shipping collection on web. `shippingAddress` configures address collection, while `shippingOptions` adds options and enables address collection automatically. Shipping callbacks receive the current checkout state and can update the open sheet. `process()` receives the buyer's shipping address and selected option.

## 2.63.1

### Patch Changes

- fc87e61: Fix Apple Pay availability when multiple buttons are created before Apple's SDK loads. Also report failed Apple Pay credential exchanges through the `error` event and fail the payment sheet.

## 2.63.0

### Minor Changes

- ddfa327: Add `payerName`, `payerEmail` and `payerPhone` to the Apple Pay `process()` payload when `requestPayerDetails` is set.

## 2.62.1

### Patch Changes

- a76ac2b: Replace the 100ms `setInterval` poll in `ApplePayButton`'s script-load wait with the SDK script's own `onload` event, removing up to ~100ms of artificial latency from `availability()`/`mount()`.
- e689131: Dedupe the redundant native `ApplePaySession.applePayCapabilities()` call in `ApplePayButton`. `availability()` now memoizes its in-flight/resolved result on the instance, so calling `.availability()` before `.mount()` (the common integration pattern for driving "checking availability" UI) no longer triggers the expensive native capability probe twice per render.
- f0c20d9: Parallelize the independent `getMerchant`/`getAppSDKConfig` requests in ApplePay's `buildSession` and GooglePay's SDK-load handler (`Promise.all`/concurrent kickoff instead of sequential awaits), removing one round-trip of latency from the critical path.

## 2.62.0

### Minor Changes

- 36a3869: Add Apple Pay request-config passthrough for `applicationData`, `supportedCountries`, pending `lineItems[].type`, and `supportsVersion` gating.
- cc146de: Add Apple Pay shipping methods and shipping type on the web SDK (`shippingMethods`, `shippingType`, `onShippingMethodSelected`). Merchants can offer selectable shipping options on one-off payment sheets; selecting a method recomputes totals (via the merchant callback or an internal amount adjustment) and the chosen method is returned on the `process()` payload as `shippingMethod`.

### Patch Changes

- a8657b5: Guard `postMessage`/`BroadcastChannel` message listeners in `EvervaultFrame`, `useMessaging`, and `useBroadcastChannel` against events with `null`/`undefined` `data`, preventing a crash when any other script on the page (browser extension, ad/analytics snippet, etc.) posts a message to the window.

## 2.61.0

### Minor Changes

- bfa92c3: Add optional Apple Pay `billingContact` / `shippingContact` prefill on the web SDK. Merchants can pass known buyer contacts via `ApplePayButtonOptions`; they are set on the Apple Pay PaymentRequest method data so the sheet shows them as defaults.
- 4f0f832: Add Apple Pay coupon code support on the web SDK (`supportsCouponCode`, `couponCode`, `onCouponCodeChange`). Merchants can update totals when the customer changes a coupon on the sheet, and optionally return `error` (`couponCodeInvalid` / `couponCodeExpired`) to surface validation feedback in the native Apple Pay UI.

### Patch Changes

- d39019b: Fix a crash in Apple Pay's `onshippingaddresschange` handler when `event.target` is `null`. This could happen during the desktop-Chrome + phone-QR "remote continuity" handoff, throwing `Cannot read properties of null (reading 'shippingAddress')` and leaving the sheet stuck on "Processing" until it timed out.

## 2.60.0

### Minor Changes

- 23160bb: Surface Apple Pay's `transactionId` (from the PKPaymentToken header) on the `EncryptedApplePayData` type returned to the `process()` callback. The backend already returns this field; it was not previously exposed on the type.

## 2.59.0

### Minor Changes

- a10d69c: Surface Apple Pay card enrichment (`funding`, `segment`, `country`, `currency`, `issuer`) and phonetic name fields (`phoneticGivenName`, `phoneticFamilyName`) on `billingContact`/`shippingContact` in the `process()` payload. These fields were already sent by the backend and browser but were not previously exposed on the `EncryptedApplePayData` type.

## 2.58.1

### Patch Changes

- Updated dependencies [8ea1295]
  - shared@1.1.25

## 2.58.0

### Minor Changes

- 7c48c0b: Add optional `appleMerchantId` to the Apple Pay web SDK. Defaults to `merchant.com.evervault.{merchantId}` for compatibility with Evervault domain verification.
- c29dcc8: Add optional `merchantCapabilities` on Apple Pay disbursement transactions so merchants can select capabilities per call, matching iOS disbursement configuration.
- 0f302ca: Add `transactionType` to the Apple Pay web `process()` payload (`oneOff`, `recurring`, or `disbursement`) based on the transaction category. `paymentDataType` continues to reflect the Apple token format returned by the credentials API (e.g. `3DSecure`).

### Patch Changes

- Updated dependencies [0d548ae]
  - types@0.23.1
  - shared@1.1.24
  - themes@0.1.24

## 2.57.0

### Minor Changes

- b454046: Expose `applePay.abort()` to programmatically dismiss an active Apple Pay session. This maps to `PaymentRequest.abort()` under the hood and fires the `cancel` event when the sheet is closed. Useful when a shipping address change requires a different currency and the merchant needs to close and reopen Apple Pay with updated transaction details.

## 2.56.1

### Patch Changes

- 996c3f5: Resolve the Apple Pay merchant-validation domain from the top-level document origin (`window.location.ancestorOrigins`) instead of the current frame's origin. This fixes Apple Pay failing with "Payment Not Completed" when the component runs inside a cross-origin iframe (e.g. a PSP-hosted widget embedded in a merchant store), where the merchant session was previously issued for the iframe host rather than the top-level merchant origin. Falls back to the current frame's origin when not embedded.

## 2.56.0

### Minor Changes

- 974e08d: Add custom brand support to the browser SDK. The `brands.create(name, options)` method lets you define custom card brands. Pass them via the new `customBrands` option on `CardOptions` and they will be forwarded to the card iframe for validation.

### Patch Changes

- shared@1.1.23

## 2.55.1

### Patch Changes

- c9459f0: - idempotency guard to prevent `handleOutcome` firing multiple times
  - removing the message listener before processing, to prevent duplicate events
  - disabling the cancel button after first click to prevent duplicate cancellation calls
- Updated dependencies [c37865d]
  - types@0.23.0
  - shared@1.1.22
  - themes@0.1.23

## 2.55.0

### Minor Changes

- 77f2288: Append "(Card is not charged)" to the merchant name in the Apple Pay sheet when the app is sandbox-flagged.

## 2.54.0

### Minor Changes

- 417b58c: Expose `card.paymentMethodType` on the Apple Pay and Google Pay payloads. The value is one of `"credit"`, `"debit"`, `"prepaid"`, or `"store"` and reflects the funding type of the card the user selected in their wallet. For Apple Pay it is sourced from `ApplePayPaymentMethod.type`; for Google Pay from `CardInfo.cardFundingSource`. This helps distinguish the selected funding type more reliably than BIN-derived fields, which can return `credit` for dual-network cards even when the user selected their debit card.

## 2.53.0

### Minor Changes

- d5bb2c5: Add a `ready` event to the Apple Pay button that fires after the button has been mounted to the DOM.

### Patch Changes

- dfac390: Fix Apple Pay availability check crashing in browsers where `ApplePaySession.applePayCapabilities` is undefined (e.g. Facebook in-app browser). The `availability()` method now returns `"unsupported"` instead of throwing a runtime error.

## 2.52.0

### Minor Changes

- cb24d28: Support setting recurring payment interval unit and count for Apple Pay

### Patch Changes

- 25b3d7b: Add Node 24 compatibility

## 2.51.1

### Patch Changes

- e9ad2b2: Bump qs

## 2.51.0

### Minor Changes

- 75802c2: Add emailRequired option to GooglePay to allow collecting email addresses.
- 57e945f: - Add colorScheme option for iframe-based UI components
  - Add colorScheme prop to compatible React components

### Patch Changes

- Updated dependencies [75802c2]
- Updated dependencies [57e945f]
  - types@0.22.0
  - themes@0.1.22

## 2.50.1

### Patch Changes

- Updated dependencies [aead3ed]
  - types@0.21.0
  - themes@0.1.21

## 2.50.0

### Minor Changes

- 68464e6: feat: support price label in Apple Pay

## 2.49.1

### Patch Changes

- Updated dependencies [5bd4977]
  - types@0.20.0
  - themes@0.1.20

## 2.49.0

### Minor Changes

- a128f57: feat: track min-width and min-height of GPay button

### Patch Changes

- Updated dependencies [a128f57]
  - types@0.19.0
  - themes@0.1.19

## 2.48.1

### Patch Changes

- Updated dependencies [f7adade]
  - types@0.18.0
  - themes@0.1.18

## 2.48.0

### Minor Changes

- c191a58: Add `validation` option to the Card Collection component to allow for customizing validation logic. Currently only supports adding regex validation for the card holder name.

### Patch Changes

- Updated dependencies [c191a58]
- Updated dependencies [e50568a]
  - types@0.17.0
  - themes@0.1.17

## 2.47.0

### Minor Changes

- 4c34f72: Expose onPaymentMethodChange hook for Apple Pay

## 2.46.0

### Minor Changes

- df76034: Add prepareTransaction method to Apple Pay button config
- 31c1ac8: Expose underlying payment card display name for Apple Pay
- e503d31: Add support for onShippingAddressChange hook for Apple Pay
- cd08b80: Better types for ApplePay onShippingAddressChange
- 8dec7e4: Add recurring payment support for Apple Pay

### Patch Changes

- c4db698: Fix prepareTransaction function for ApplePay
- Updated dependencies [df76034]
- Updated dependencies [31c1ac8]
- Updated dependencies [e503d31]
- Updated dependencies [2640be6]
- Updated dependencies [8dec7e4]
  - types@0.16.0
  - themes@0.1.16

## 2.45.0

### Minor Changes

- 311f567: Adds support for requesting billing address information with Google Pay.

  You can now collect billing address information using the `billingAddress` option.

  ```js
  const googlePay = evervault.ui.googlePay(transaction, {
      billingAddress: true,
      process: async () => {
          ...
      }
  });
  ```

  You can also specific the address format and request a phone number by using an object instead of a boolean.

  ```js
  const googlePay = evervault.ui.googlePay(transaction, {
      billingAddress: {
          format: 'MIn',
          phoneNumber: true
      },
      process: async () => {
          ...
      }
  });
  ```

### Patch Changes

- Updated dependencies [311f567]
  - types@0.15.0
  - themes@0.1.15

## 2.44.1

### Patch Changes

- Updated dependencies [50727af]
  - types@0.14.0
  - themes@0.1.14

## 2.44.0

### Minor Changes

- 6cf0f6f: Adds a new `allow3DigitAmexCVC` option which allows you to configure whether or not 3 digit CVC should be treated as invalid or not. The default value is true.

## 2.43.0

### Minor Changes

- 8bc00d1: - Adds a new `availability` method to the Apple Pay component to check if Apple Pay is available on the current device.
  - Deprecates the old Apple Pay implmentation in favour of the new one which supports third party browsers.

## 2.42.3

### Patch Changes

- d034694: Improve types for apple pay process event

## 2.42.2

### Patch Changes

- 0fa1b24: Handle cases when the Apple Pay script may have already been added to the DOM
- c9da9f5: Add unmount method to Apple Pay component
- d0142c5: Add support for passing integers for size values in new Apple Pay component

## 2.42.1

### Patch Changes

- 99f31d5: Read API URL from client for Apple Pay

## 2.42.0

### Minor Changes

- ff847c2: Apple Pay Beta
  A new `applePayButton` component has been introduced to render the Apple Pay Button inside of
  the main document to allow for third party browser support.

## 2.41.0

### Minor Changes

- 9be6df7: Add support for requesting payer name, email and phone number with Apple Pay

### Patch Changes

- Updated dependencies [9be6df7]
  - types@0.13.0
  - themes@0.1.13

## 2.40.2

### Patch Changes

- Updated dependencies [6286f09]
  - types@0.12.0
  - themes@0.1.12

## 2.40.1

### Patch Changes

- 1e38f67: Change casing on the new outcome possibility - aborted-on-challenge

## 2.40.0

### Minor Changes

- d7be3df: Send specific outcome for failOnChallenge

### Patch Changes

- Updated dependencies [d7be3df]
  - types@0.11.0
  - themes@0.1.11

## 2.39.0

### Minor Changes

- bbc7673: feat: Add Apple Pay Disbursements. bugfix: Use domain of parent component, not UI components.

### Patch Changes

- Updated dependencies [bbc7673]
  - types@0.10.0
  - themes@0.1.10

## 2.38.1

### Patch Changes

- 2987a2a: Validate that URL's provided to SDK are not empty, if they are the default values are used

## 2.38.0

### Minor Changes

- f24dcf9: Update apple pay to use the Payment Request API

### Patch Changes

- Updated dependencies [f24dcf9]
  - types@0.9.0
  - themes@0.1.9

## 2.37.2

### Patch Changes

- Updated dependencies [ffb19d1]
  - types@0.8.0
  - themes@0.1.8

## 2.37.1

### Patch Changes

- Updated dependencies [446bbcb]
  - types@0.7.0
  - themes@0.1.7

## 2.37.0

### Minor Changes

- 4928702: Add redactCVC option to visually redact the CVC value
- cd40338: - Send merchantOrigin for Google Pay
  - Update iFrame allow value to "payments \*"
  - Update Apple Pay to use domain instead of applePayIdentifier

### Patch Changes

- Updated dependencies [cd40338]
  - types@0.6.0
  - themes@0.1.6

## 2.36.0

### Minor Changes

- d859786: Add failOnChallenge option to ThreeDSecure UI Component

## 2.35.0

### Minor Changes

- 3847a73: - Adds focus, blur, keyup and keydown events to the Card component to track interactions with inputs inside of the Card component.
  - Updates the payload from the card component to include the parsed month & year even when the entered expiry is invalid. Previously the expiry value would only be returned when the entered value is valid.

### Patch Changes

- Updated dependencies [3847a73]
  - types@0.5.0
  - themes@0.1.5

## 2.34.0

### Minor Changes

- 82a30c0: Add support for Apple Pay and Google Pay wallets

### Patch Changes

- Updated dependencies [82a30c0]
  - types@0.4.0
  - themes@0.1.4

## 2.33.0

### Minor Changes

- f537d5f: Revert mobile wallet release

## 2.32.0

### Minor Changes

- 57633ec: Add defaultValues option to allow passing a default card holder name to the card component

## 2.31.0

### Minor Changes

- be19a4c: Add support for rendering card icons in the Card component

## 2.30.0

### Minor Changes

- cdfb8fe: Add 'validate' event to card components

## 2.29.0

### Minor Changes

- 8d76d70: Add dependency for handling ASN.1 encoding

## 2.28.0

### Minor Changes

- 3156568: Add autoProgress option to Card component to automatically progress to the next input when an input becomes valid.

### Patch Changes

- Updated dependencies [3156568]
  - types@0.3.0
  - themes@0.1.3

## 2.27.0

### Minor Changes

- 1df9ba2: Add functionality to disable autoCompletion for fields in the Card component
- e2f0721: Adds 3DS method support

### Patch Changes

- Updated dependencies [1df9ba2]
- Updated dependencies [e2f0721]
  - types@0.2.0
  - themes@0.1.2

## 2.26.0

### Minor Changes

- 05eda8e: Adds new ThreeDSecure UI Component for handling 3D Secure authentication

## 2.25.2

### Patch Changes

- 408c73e: remove dead code

## 2.25.1

### Patch Changes

- Updated dependencies [b300278]
  - themes@0.1.1

## 2.25.0

### Minor Changes

- 621ca95: Add form rendering to UI components

### Patch Changes

- Updated dependencies [621ca95]
  - themes@0.1.0
  - types@0.1.0

## 2.24.0

### Minor Changes

- efcd3b0: Remove hubspot form integration code

## 2.23.2

### Patch Changes

- Updated dependencies [1ff4434]
  - themes@0.0.1
  - types@0.0.1

## 2.23.1

### Patch Changes

- 8fe5c04: Removed Data Role Encryption for Files

## 2.23.0

### Minor Changes

- a96e24b: Add acceptedBrands option

## 2.22.1

### Patch Changes

- 43d5607: bugfix: add support for required HTML fields

## 2.22.0

### Minor Changes

- feb39bd: feat: support thirdparty forms for evervault Form encryption

### Patch Changes

- 073560b: fix: specify form uuid for thirdparties

## 2.21.0

### Minor Changes

- 7d527ee: Adding enableFormEncryption to protect forms on websites

## 2.20.0

### Minor Changes

- be782c6: The encrypt function has been enhanced to accept an optional Data Role. This role, once specified, is associated with the data upon encryption. Data Roles can be created in the Evervault Dashboard (Data Roles section) and provide a mechanism for setting clear rules that dictate how and when data, tagged with that role, can be decrypted.

## 2.19.0

### Minor Changes

- 36b1cda: Add async init function to initialize the SDK

## 2.18.0

### Minor Changes

- 352e74b: Adds a new 'fields' option for Card components that can be used to configure which fields should be shown inside of the component. By default the number, expiry and cvc fields will be shown. The available options for fields are 'name', 'number', 'expiry' and 'cvc'

## 2.17.0

### Minor Changes

- df5d317: Adds UI Components

  You can read more about UI Components, and how to upgrade from Inputs here: https://docs.evervault.com/primitives/ui-components

## 2.16.0

### Minor Changes

- 2b86a33: Adds UI Components

  You can read more about UI Components, and how to upgrade from Inputs here: https://docs.evervault.com/primitives/ui-components

## 2.15.1

### Patch Changes

- 84ee172: Fix casting issue in the response of the `decrypt()` function

## 2.15.0

### Minor Changes

- 5a2c188: Patch a bug caused by wrapping the payload in the `decrypt()` function in an object.

## 2.14.2

### Patch Changes

- 5c39813: Add detailed type annotation so SDK to ensure correct types in testing and allow for users to have types when using typescript

## 2.14.1

### Patch Changes

- 4a1ac83: fix error serialization in safari

## 2.14.0

### Minor Changes

- a7df413: feat: added Labels and Custom Styles to Evervault Reveal

## 2.13.0

### Minor Changes

- def1ba2: Add error handling to Reveal. Performance improvement by not loading Evervault SDK on Reveal, as it is not required

## 2.12.0

### Minor Changes

- a1c73da: feat: add more config for Evervault Reveal

### Patch Changes

- 83f693f: fix: fix a bug where browser sdk wouldn't encrypt in debug mode for free teams
- 416915b: fix: fix header serialization

## 2.11.0

### Minor Changes

- 349bd47: improve darkmode support for inputs/reveal

### Patch Changes

- 349bd47: fix inputs auto resizing

## 2.10.0

### Minor Changes

- 02e2ed1: feat: added evervault reveal functionality

### Patch Changes

- 95927f5: fix: remove label from reveal

## 2.9.0

### Minor Changes

- f228f34: Add disableExpiry support to Evervault Inputs. This allows inputs to be rendered with only the card number field.

## 2.8.0

### Minor Changes

- c2a4b11: Added a function to call the Decrypt API using a single-use token

### Patch Changes

- 661eba2: Change auth scheme
- b1f8a95: Update context resolution for browser SDK - compare window origin against inputs url.

## 2.7.2

### Patch Changes

- a5392b2: use Promise.all for encrypting arrays
- 77ea201: move inputs to typescript

## 2.7.1

### Patch Changes

- 2939642: use window.postMessage to send inputs loaded status for better browser compatibility

## 2.7.0

### Minor Changes

- 09bd2c1: add type declarations

### Patch Changes

- 5c22c45: revert fontUrl santitization

## 2.6.1

### Patch Changes

- ff0c619: move crypto module to typescript
- 8fb7c01: Fix sri plugin not returning hashes
- 7716fc4: deprecate forms module
- 5b299d8: clean up tsconfig
- 5b089d0: rename main js to ts only
- dcd8844: actually typechecking and docs for main module
- 4e49d48: format files
- 3a81a8f: change inputs module to typescript
- 456eeaf: move http module to typescript

## 2.6.0

### Minor Changes

- bc3a1f2: added loading status for inputs iframe

### Patch Changes

- 27b299c: missing commit for inputs loading status
- d8d0198: jsdocs for curves
- ab2ea93: move utils to ts
- d110203: rename config to typescript file
- 0f89511: Convert error file to TypeScript and remove unused code
- 0adecdb: Remove unused uuid util

## 2.5.0

### Minor Changes

- 5a22e4c: Update File Encryption to calculate CRC32 checksums for each encrypted file
