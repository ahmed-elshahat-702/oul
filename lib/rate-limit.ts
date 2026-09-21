import "server-only";
import { createHash } from "node:crypto";
import { redis } from "@/lib/redis";

const WINDOW_SECONDS = 60 * 60;
const MAX_MESSAGES_PER_WINDOW = 5;
type RateLimitResult = { allowed: true } | { allowed: false; reason: "limited" | "unavailable" };
function keyPart(value: string) { return createHash("sha256").update(value).digest("hex"); }

/** Limits sends per fingerprint and recipient without storing raw input in Redis. */
export async function checkMessageRateLimit(fingerprint: string, recipient: string): Promise<RateLimitResult> {
  if (!redis) return { allowed: false, reason: "unavailable" };
  const key = `rate-limit:message:${keyPart(fingerprint)}:${keyPart(recipient.toLowerCase())}`;
  try {
    if (redis.status === "wait") await redis.connect();
    const count = await redis.incr(key);
    if (count === 1) await redis.expire(key, WINDOW_SECONDS);
    return count <= MAX_MESSAGES_PER_WINDOW ? { allowed: true } : { allowed: false, reason: "limited" };
  } catch {
    return { allowed: false, reason: "unavailable" };
  }
}
