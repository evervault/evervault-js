import {
  createDecipheriv,
  createECDH,
  createHash,
  ECDH,
  type ECDH as NodeECDH,
} from "node:crypto";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import {
  describe,
  expect,
  it,
  beforeAll,
  afterAll,
  afterEach,
  beforeEach,
} from "vitest";
import { CURVE_FORMATS, type Curve } from "@repo/encryption/core";
// The KDF input is the ephemeral key DER-encoded with explicit curve
// parameters, which Node cannot produce. This encoder gives the same bytes
// as `openssl ec -pubout -param_enc explicit`.
import { CURVES } from "../../encryption/src/curves";
import EvervaultClient from "../lib/main";
import { errors } from "../lib/utils";
import { setupCrypto } from "./setup";

const TEAM = "team_test";
const APP = "app_test";

const NODE_CURVE_NAMES: Record<Curve, string> = {
  "P-256": "prime256v1",
  "P-384": "secp384r1",
};

interface AppKeyPair {
  ecdh: NodeECDH;
  uncompressed: string;
  compressed: string;
}

function generateAppKey(curve: Curve): AppKeyPair {
  const ecdh = createECDH(NODE_CURVE_NAMES[curve]);
  ecdh.generateKeys();
  return {
    ecdh,
    uncompressed: ecdh.getPublicKey("base64", "uncompressed"),
    compressed: ecdh.getPublicKey("base64", "compressed"),
  };
}

function deriveAesKey(
  appKey: AppKeyPair,
  curve: Curve,
  ephemeralCompressed: Buffer,
): Buffer {
  const ephemeralUncompressed = ECDH.convertKey(
    ephemeralCompressed,
    NODE_CURVE_NAMES[curve],
    undefined,
    undefined,
    "uncompressed",
  ) as Buffer;
  const sharedSecret = appKey.ecdh.computeSecret(ephemeralUncompressed);
  return createHash("sha256")
    .update(sharedSecret)
    .update(Buffer.from([0x00, 0x00, 0x00, 0x01]))
    .update(
      CURVES[curve].encodePublicKey(ephemeralUncompressed.toString("base64")),
    )
    .digest();
}

function aesGcmDecrypt(
  key: Buffer,
  iv: Buffer,
  ciphertextAndTag: Buffer,
  aad: Buffer,
): Buffer {
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAAD(aad);
  decipher.setAuthTag(ciphertextAndTag.subarray(-16));
  return Buffer.concat([
    decipher.update(ciphertextAndTag.subarray(0, -16)),
    decipher.final(),
  ]);
}

/** Decrypts an `ev:` string that the SDK made, for a non-debug string value. */
function decryptString(
  encrypted: string,
  appKey: AppKeyPair,
  curve: Curve,
): string {
  const [prefix, version, iv, ephemeral, payload, end] = encrypted.split(":");
  expect(prefix).toBe("ev");
  expect(end).toBe("$");
  expect(version).toBe(CURVE_FORMATS[curve].version);

  const ephemeralCompressed = Buffer.from(ephemeral, "base64");
  const aad = Buffer.concat([
    // String datatype (0) and the curve's AAD version number.
    Buffer.from([CURVE_FORMATS[curve].aadVersionNumber]),
    ephemeralCompressed,
    Buffer.from(appKey.compressed, "base64"),
  ]);
  const plaintext = aesGcmDecrypt(
    deriveAesKey(appKey, curve, ephemeralCompressed),
    Buffer.from(iv, "base64"),
    Buffer.from(payload, "base64"),
    aad,
  );
  const metadataLength = plaintext.readUInt16LE(0);
  return plaintext.subarray(2 + metadataLength).toString("utf8");
}

async function decryptFile(
  encrypted: Blob,
  appKey: AppKeyPair,
  curve: Curve,
): Promise<Buffer> {
  const bytes = Buffer.from(await encrypted.arrayBuffer());
  expect(bytes[6]).toBe(CURVE_FORMATS[curve].fileVersionNumber);
  const dataOffset = bytes.readUInt16LE(7);
  const keyLength = (CURVES[curve].uncompressedKeyLength + 1) / 2;
  // identifier (6) + version (1) + offset (2) + key + IV (12) + flags (1)
  expect(dataOffset).toBe(6 + 1 + 2 + keyLength + 12 + 1);

  const ephemeralCompressed = bytes.subarray(9, 9 + keyLength);
  const iv = bytes.subarray(9 + keyLength, 9 + keyLength + 12);
  return aesGcmDecrypt(
    deriveAesKey(appKey, curve, ephemeralCompressed),
    iv,
    bytes.subarray(dataOffset, -4), // the last 4 bytes are the CRC32
    Buffer.from(appKey.compressed, "base64"),
  );
}

const p256 = generateAppKey("P-256");
const p384 = generateAppKey("P-384");

let keysResponse: Record<string, string>;

const server = setupServer(
  http.get("https://keys.evervault.com/:team/apps/:app", () =>
    HttpResponse.json({ teamUuid: TEAM, appUuid: APP, ...keysResponse }),
  ),
);

describe("curve option", () => {
  beforeAll(() => {
    setupCrypto();
    server.listen();
  });
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());
  beforeEach(() => {
    keysResponse = {
      ecdhP256Key: p256.compressed,
      ecdhP256KeyUncompressed: p256.uncompressed,
      ecdhP384Key: p384.compressed,
      ecdhP384KeyUncompressed: p384.uncompressed,
    };
  });

  it("encrypts with P-384 by default", async () => {
    const ev = new EvervaultClient(TEAM, APP);
    const encrypted = await ev.encrypt("Big Secret");
    expect(decryptString(encrypted, p384, "P-384")).toBe("Big Secret");
  });

  it("encrypts with P-256 when curve is P-256", async () => {
    const ev = new EvervaultClient(TEAM, APP, { curve: "P-256" });
    const encrypted = await ev.encrypt("Big Secret");
    expect(decryptString(encrypted, p256, "P-256")).toBe("Big Secret");
  });

  it.each(["P-256", "P-384"] as const)(
    "encrypts files with %s",
    async (curve) => {
      const ev = new EvervaultClient(TEAM, APP, { curve });
      const file = new File(["file contents"], "a.txt");
      const encrypted = await ev.encrypt(file);
      const appKey = curve === "P-384" ? p384 : p256;
      // The FileReader polyfill in `setupCrypto` reads every file as 0x00.
      expect(await decryptFile(encrypted, appKey, curve)).toEqual(
        Buffer.from([0x00]),
      );
    },
  );

  it("fails when the app has no key for the curve", async () => {
    keysResponse = {
      ecdhP256Key: p256.compressed,
      ecdhP256KeyUncompressed: p256.uncompressed,
    };
    const ev = new EvervaultClient(TEAM, APP);
    await expect(ev.encrypt("Big Secret")).rejects.toThrow(
      "The app's keys do not include a P-384 key",
    );
  });

  it.each(["P-256", "P-384"] as const)(
    "takes the curve from a supplied %s publicKey",
    async (curve) => {
      const appKey = curve === "P-384" ? p384 : p256;
      const ev = new EvervaultClient(TEAM, APP, {
        publicKey: appKey.uncompressed,
      });
      const encrypted = await ev.encrypt("Big Secret");
      expect(decryptString(encrypted, appKey, curve)).toBe("Big Secret");
    },
  );

  it("rejects a curve that does not match the publicKey", () => {
    expect(
      () =>
        new EvervaultClient(TEAM, APP, {
          publicKey: p256.uncompressed,
          curve: "P-384",
        }),
    ).toThrow(errors.InitializationError);
  });

  it("rejects an unsupported curve", () => {
    expect(
      () =>
        new EvervaultClient(TEAM, APP, {
          curve: "P-521" as Curve,
        }),
    ).toThrow(errors.InitializationError);
  });

  it("encrypts with the P-256 debug key in debug mode", async () => {
    const ev = new EvervaultClient(TEAM, APP, { isDebugMode: true });
    const encrypted = await ev.encrypt("Big Secret");
    expect(encrypted).toMatch(
      new RegExp(`^ev:debug:${CURVE_FORMATS["P-256"].version}:`),
    );
  });
});
