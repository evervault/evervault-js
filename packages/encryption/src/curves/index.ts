import * as P256 from "./p256";
import * as P384 from "./p384";

export const SUPPORTED_CURVES = ["P-256", "P-384"] as const;

/** A curve the SDK can encrypt with, by its Web Crypto `namedCurve` name. */
export type Curve = (typeof SUPPORTED_CURVES)[number];

interface CurveDetails {
  /** The size of the ECDH shared secret, in bits. */
  sharedSecretBits: number;
  /** The length of an uncompressed public key, in bytes. */
  uncompressedKeyLength: number;
  encodePublicKey: (decompressedPublicKey: string) => Uint8Array;
}

export const CURVES: Record<Curve, CurveDetails> = {
  "P-256": {
    sharedSecretBits: 256,
    uncompressedKeyLength: 65,
    encodePublicKey: P256.encodePublicKey,
  },
  "P-384": {
    sharedSecretBits: 384,
    uncompressedKeyLength: 97,
    encodePublicKey: P384.encodePublicKey,
  },
};

export function isSupportedCurve(value: unknown): value is Curve {
  return SUPPORTED_CURVES.some((curve) => curve === value);
}

/**
 * Finds the curve of a base64 uncompressed public key from its length.
 * Returns `undefined` if the length does not match a supported curve.
 */
export function curveOfUncompressedKey(
  uncompressedKeyLength: number
): Curve | undefined {
  return SUPPORTED_CURVES.find(
    (curve) => CURVES[curve].uncompressedKeyLength === uncompressedKeyLength
  );
}
