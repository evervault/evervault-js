// The encryption primitives, for packages that bundle them and manage their
// own keys. This entry point has no side effects: unlike `index.ts`, it does
// not read `import.meta.env` or fetch keys.
export { CoreCrypto } from "./crypto";
export { CURVE_FORMATS, DEFAULT_CURVE, createEncryptionConfig } from "./config";
export type { CurveFormat, EncryptionSubConfig } from "./config";
export {
  SUPPORTED_CURVES,
  curveOfUncompressedKey,
  isSupportedCurve,
} from "./curves";
export type { Curve } from "./curves";
export { base64StringToUint8Array, uint8ArrayToBase64String } from "./encoding";
export * as Datatypes from "./utils/datatypes";
export * as errors from "./utils/errors";
export { default as deriveSharedSecret } from "./utils/deriveSharedSecret";
export { default as ecPointCompress } from "./utils/ecPointCompress";
export { default as selectAppKey } from "./utils/selectAppKey";
export type { AppKeyMaterial } from "./utils/selectAppKey";
