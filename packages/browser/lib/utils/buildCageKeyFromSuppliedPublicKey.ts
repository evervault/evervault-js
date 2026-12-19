import {
  base64StringToUint8Array,
  ecPointCompress,
  uint8ArrayToBase64String,
  type Curve,
} from "@repo/encryption/core";
import type { KeyConfig } from "../config";

export default function buildCageKeyFromSuppliedPublicKey(
  publicKey: string,
  curve: Curve,
): KeyConfig {
  const compressedKey = ecPointCompress(base64StringToUint8Array(publicKey));
  const compressedKeyString = uint8ArrayToBase64String(
    new Uint8Array(compressedKey),
  );
  return curve === "P-384"
    ? {
        ecdhP384KeyUncompressed: publicKey,
        ecdhP384Key: compressedKeyString,
        isDebugMode: false,
      }
    : {
        ecdhP256KeyUncompressed: publicKey,
        ecdhP256Key: compressedKeyString,
        isDebugMode: false,
      };
}
