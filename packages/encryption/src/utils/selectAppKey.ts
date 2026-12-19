import type { Curve } from "../curves";
import { CageKeyError } from "./errors";

/** The public keys of an app, as the keys endpoint returns them. */
export interface AppKeyMaterial {
  ecdhP256Key?: string;
  ecdhP256KeyUncompressed?: string;
  ecdhP384Key?: string;
  ecdhP384KeyUncompressed?: string;
}

const KEY_FIELDS = {
  "P-256": ["ecdhP256Key", "ecdhP256KeyUncompressed"],
  "P-384": ["ecdhP384Key", "ecdhP384KeyUncompressed"],
} as const satisfies Record<Curve, readonly [string, string]>;

/**
 * Picks the app's public key for `curve`. Throws if the app has no key for the
 * curve: the SDK does not fall back to another curve.
 */
export default function selectAppKey(
  appKey: AppKeyMaterial,
  curve: Curve
): { compressed: string; uncompressed: string } {
  const [compressedField, uncompressedField] = KEY_FIELDS[curve];
  const compressed = appKey[compressedField];
  const uncompressed = appKey[uncompressedField];
  if (!compressed || !uncompressed) {
    throw new CageKeyError(
      `The app's keys do not include a ${curve} key. To encrypt with another curve, set the \`curve\` option.`
    );
  }
  return { compressed, uncompressed };
}
