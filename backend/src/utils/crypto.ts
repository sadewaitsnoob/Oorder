import { createHash, createHmac, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { env } from "../config/env";

export const newToken = (bytes = 32): string => randomBytes(bytes).toString("base64url");
export const newId = (): string => randomUUID();
export const sha256 = (value: string): string => createHash("sha256").update(value).digest("hex");
export const trackingTokenForCheckout = (guestId: string, idempotencyKey: string): string =>
  createHmac("sha256", env.AUTH_SECRET).update(`oorder:tracking:${guestId}:${idempotencyKey}`).digest("base64url");

export function safeEqualHash(raw: string, expectedHash: string): boolean {
  const actual = Buffer.from(sha256(raw), "hex");
  const expected = Buffer.from(expectedHash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
