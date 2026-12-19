import type { Curve } from "./curves";

const MAX_FILE_SIZE_IN_MB = 25 as const;

/** The curve the SDK encrypts with when the caller does not choose one. */
export const DEFAULT_CURVE: Curve = "P-384";

const encryptionConstants = {
  cipherAlgorithm: "aes-256-gcm" as const,
  keyLength: 32 as const, // bytes
  ivLength: 12 as const, // bytes
  authTagLength: 128 as const, // bits
  publicHash: "sha256" as const,
  versions: {
    NOC: "NOC" as const, // (Tk9D) NIST-P256 KDF
    BFS: "QkTC" as const, // (TENZ) NIST-P256 KDF with metadata
  },
  header: {
    iss: "evervault" as const,
    version: 1 as const,
  },
  maxFileSizeInMB: MAX_FILE_SIZE_IN_MB,
  maxFileSizeInBytes: MAX_FILE_SIZE_IN_MB * 1024 * 1024,
};

export type EncryptionSubConfig = typeof encryptionConstants & {
  publicKey?: string;
  curve: Curve;
};

export const createEncryptionConfig = (
  publicKey?: string,
  curve: Curve = DEFAULT_CURVE
) =>
  ({
    ...encryptionConstants,
    publicKey,
    curve,
  }) satisfies EncryptionSubConfig;

/** How the ciphertext identifies the curve that encrypted it. */
export interface CurveFormat {
  /** The version segment of an encrypted string: `ev:<version>:...`. */
  version: string;
  /** The low 4 bits of the first byte of the AAD. */
  aadVersionNumber: number;
  /** The version byte in the header of an encrypted file. */
  fileVersionNumber: number;
}

export const CURVE_FORMATS: Record<Curve, CurveFormat> = {
  "P-256": {
    version: encryptionConstants.versions.BFS,
    aadVersionNumber: 1,
    fileVersionNumber: 0x03,
  },
  // TODO(P-384): PLACEHOLDER VALUES. The backend has not defined the P-384
  // ciphertext format yet. Replace these with the values it uses before this
  // ships, or nothing can decrypt the output.
  "P-384": {
    version: "TODOP384",
    aadVersionNumber: 2,
    fileVersionNumber: 0x04,
  },
};
