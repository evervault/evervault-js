// The encryption primitives, for packages that bundle them and manage their
// own keys. This entry point has no side effects: unlike `index.ts`, it does
// not read `import.meta.env` or fetch keys.
export { CoreCrypto } from "./crypto";
export { createEncryptionConfig } from "./config";
export type { EncryptionSubConfig } from "./config";
export { base64StringToUint8Array, uint8ArrayToBase64String } from "./encoding";
export * as Datatypes from "./utils/datatypes";
export * as errors from "./utils/errors";
export { default as deriveSharedSecret } from "./utils/deriveSharedSecret";
export { default as ecPointCompress } from "./utils/ecPointCompress";
