import "server-only";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";

/** Produces a non-reversible, daily-rotating identifier for abuse controls. */
export async function getRequestFingerprint(): Promise<string | null> {
  const secret =
    process.env.FINGERPRINT_SECRET ||
    (process.env.NODE_ENV !== "production" ? "dev-fallback-salt-oul" : null);
  if (!secret) return null;
  const requestHeaders = await headers();
  const forwardedFor = requestHeaders.get("x-forwarded-for");
  const ip =
    forwardedFor?.split(",", 1)[0]?.trim() ||
    requestHeaders.get("x-real-ip") ||
    "unknown";
  const userAgent = requestHeaders.get("user-agent") || "unknown";
  const day = new Date().toISOString().slice(0, 10);
  return createHmac("sha256", secret)
    .update(`${day}\u0000${ip}\u0000${userAgent}`)
    .digest("hex");
}
