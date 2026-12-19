import {
  DEFAULT_CURVE,
  SUPPORTED_CURVES,
  base64StringToUint8Array,
  createEncryptionConfig,
  curveOfUncompressedKey,
  errors,
  isSupportedCurve,
  type AppKeyMaterial,
  type Curve,
  type EncryptionSubConfig,
} from "@repo/encryption/core";

export type { Curve, EncryptionSubConfig };

const KEYS_URL = "https://keys.evervault.com";
const INPUTS_ORIGIN = "https://inputs.evervault.com";
const API_URL = "https://api.evervault.com";
const UI_COMPONENTS_URL = "https://ui-components.evervault.com";

export interface ConfigUrls {
  keysUrl?: string;
  inputsUrl?: string;
  inputsOrigin?: string;
  apiUrl?: string;
  componentsUrl?: string;
}

export interface HttpConfig {
  keysUrl: string;
  apiUrl: string;
}

export interface InputConfig {
  inputsOrigin: string;
}

export interface ComponentsConfig {
  url: string;
}

export interface KeyConfig extends AppKeyMaterial {
  isDebugMode: boolean;
}

export type SdkContext = "inputs" | "default";

const DEFAULT_CONFIG_URLS = {
  keysUrl: KEYS_URL,
  apiUrl: API_URL,
  inputsOrigin: INPUTS_ORIGIN,
  componentsUrl: UI_COMPONENTS_URL,
} satisfies ConfigUrls;

// TODO(P-384): there is no P-384 debug key yet, so debug mode encrypts with
// P-256 whatever the `curve` option says. Add the backend's P-384 debug key
// here, and remove `DEBUG_KEY_CURVE`.
export const DEBUG_KEY_CURVE: Curve = "P-256";

const debugKey = {
  ecdhP256KeyUncompressed:
    "BF1/Mo85D7t/XvC3I+YYpJvP+OsSyxIbSrhtDhg1SClQ2xdoyGpXYrplO/f8AZ+7cGkUnMF3tzSfLC5Io8BuNyw=" as const,
  ecdhP256Key: "Al1/Mo85D7t/XvC3I+YYpJvP+OsSyxIbSrhtDhg1SClQ" as const,
  isDebugMode: true,
} as const satisfies KeyConfig;

export interface Config {
  teamId: string;
  appId: string;
  encryption: EncryptionSubConfig;
  http: HttpConfig;
  input: InputConfig;
  components: ComponentsConfig;
  debugKey: typeof debugKey;
}

export default function Config(
  teamId: string,
  appId: string,
  customUrls?: ConfigUrls,
  publicKey?: string,
  curve?: Curve,
): Config {
  return {
    teamId,
    appId,
    encryption: createEncryptionConfig(
      publicKey,
      resolveCurve(curve, publicKey),
    ),
    http: {
      keysUrl: validateSet(customUrls?.keysUrl, DEFAULT_CONFIG_URLS.keysUrl),
      apiUrl: validateSet(customUrls?.apiUrl, API_URL),
    },
    components: {
      url: validateSet(
        customUrls?.componentsUrl,
        DEFAULT_CONFIG_URLS.componentsUrl,
      ),
    },
    input: {
      inputsOrigin: validateSet(
        customUrls?.inputsOrigin,
        DEFAULT_CONFIG_URLS.inputsOrigin,
      ),
    },
    debugKey,
  };
}

/**
 * The curve to encrypt with. A supplied public key sets the curve, because the
 * SDK can only encrypt to a key on its own curve. Otherwise the `curve` option
 * sets it, and without the option the SDK uses `DEFAULT_CURVE`.
 */
function resolveCurve(curve?: Curve, publicKey?: string): Curve {
  if (curve !== undefined && !isSupportedCurve(curve)) {
    throw new errors.InitializationError(
      `curve must be one of ${SUPPORTED_CURVES.map((c) => `"${c}"`).join(", ")}`,
    );
  }
  if (publicKey === undefined) {
    return curve ?? DEFAULT_CURVE;
  }
  const keyCurve = curveOfUncompressedKey(
    base64StringToUint8Array(publicKey).length,
  );
  if (keyCurve === undefined) {
    throw new errors.InitializationError(
      "publicKey must be an uncompressed P-256 or P-384 public key",
    );
  }
  if (curve !== undefined && curve !== keyCurve) {
    throw new errors.InitializationError(
      `publicKey is a ${keyCurve} key, but curve is "${curve}"`,
    );
  }
  return keyCurve;
}

// Ensure that the value is a string and is not empty. If the value is not then return the default value
function validateSet(
  value: string | undefined | null | String, // eslint-disable-line @typescript-eslint/no-wrapper-object-types
  defaultValue: string,
): string {
  if (
    typeof value === "undefined" ||
    value === null ||
    (typeof value !== "string" && !(value instanceof String)) ||
    value.length === 0
  ) {
    return defaultValue;
  }
  if (value instanceof String) {
    return value.toString();
  }

  return value;
}
