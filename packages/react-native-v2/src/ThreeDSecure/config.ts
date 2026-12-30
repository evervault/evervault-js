declare const process: { env: Record<string, string | undefined> };

export const EV_API_DOMAIN = process.env.EV_API_DOMAIN || "api.evervault.com";
export const CHALLENGE_DOMAIN_3DS =
  process.env.CHALLENGE_DOMAIN_3DS || "3ds.evervault.com";
