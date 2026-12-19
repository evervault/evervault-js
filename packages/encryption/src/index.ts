import { createEncryptionConfig, DEFAULT_CURVE } from "./config";
import { CoreCrypto } from "./crypto";
import { base64StringToUint8Array } from "./encoding";
import { KEYS_URL } from "./env";
import type { Curve } from "./curves";
import { AppKey } from "./types";
import { isEmptyString } from "./utils/datatypes";
import deriveSharedSecret from "./utils/deriveSharedSecret";
import selectAppKey from "./utils/selectAppKey";

export default class Encryption {
  team: string;
  app: string;
  curve: Curve;
  #cryptoPromise: Promise<CoreCrypto>;
  // TODO: Support debug mode
  #debugMode: boolean = false;

  constructor(team: string, app: string, curve: Curve = DEFAULT_CURVE) {
    this.team = team;
    this.app = app;
    this.curve = curve;
    this.#cryptoPromise = this.#setupCrypto();
  }

  async encrypt(data: unknown, role?: string): Promise<any> {
    // Ignore empty strings — encrypting an empty string in Safari causes an Operation Specific Error.
    if (isEmptyString(data)) {
      return data;
    }

    const crypto = await this.#cryptoPromise;
    return crypto.encrypt(data, role);
  }

  // TODO: Support public keys and debug keys
  async #setupCrypto() {
    const key = selectAppKey(await this.#getKey(), this.curve);

    const keyPair = await window.crypto.subtle.generateKey(
      {
        name: "ECDH",
        namedCurve: this.curve,
      },
      true,
      ["deriveBits", "deriveKey"]
    );

    const derivedAesKey = await deriveSharedSecret(
      keyPair,
      key.uncompressed,
      keyPair.publicKey,
      this.curve
    );

    return new CoreCrypto(
      base64StringToUint8Array(key.compressed),
      keyPair.publicKey,
      derivedAesKey,
      createEncryptionConfig(undefined, this.curve),
      this.#debugMode
    );
  }

  async #getKey() {
    try {
      // TODO: Hardcoded to context=default. Not sure if we need context anymore?
      const keyEndpoint = new URL(
        `${this.team}/apps/${this.app}?context=default`,
        KEYS_URL
      );

      const response = await fetch(keyEndpoint);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const body = (await response.json()) as AppKey;
      const { headers } = response;

      return {
        ...body,
        isDebugMode: headers.get("X-Evervault-Inputs-Debug-Mode") === "true",
      };
    } catch (err) {
      throw "An error occurred while retrieving the apps key";
    }
  }
}
