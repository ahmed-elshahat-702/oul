import "server-only";
import { createHash } from "node:crypto";
import { getRedisClient, redis } from "@/lib/redis";

const WINDOW_SECONDS = 60 * 60;
const MAX_MESSAGES_PER_WINDOW = 5;
type RateLimitResult = { allowed: true } | { allowed: false; reason: "limited" | "unavailable" };
function keyPart(value: string) { return createHash("sha256").update(value).digest("hex"); }

// In-memory fallback if Redis is offline, disconnected, or times out
const memoryRateLimitMap = new Map<string, { count: number; resetAt: number }>();

function checkMemoryRateLimit(key: string): RateLimitResult {
  const now = Date.now();
  const record = memoryRateLimitMap.get(key);

  if (!record || record.resetAt <= now) {
    memoryRateLimitMap.set(key, { count: 1, resetAt: now + WINDOW_SECONDS * 1000 });
    return { allowed: true };
  }

  record.count += 1;
  if (record.count <= MAX_MESSAGES_PER_WINDOW) {
    return { allowed: true };
  }

  return { allowed: false, reason: "limited" };
}

/** Limits sends per fingerprint and recipient without storing raw input in Redis. */
export async function checkMessageRateLimit(fingerprint: string, recipient: string): Promise<RateLimitResult> {
  const key = `rate-limit:message:${keyPart(fingerprint)}:${keyPart(recipient.toLowerCase())}`;
  const client = getRedisClient() ?? redis;

  if (!client) {
    return checkMemoryRateLimit(key);
  }

  try {
    if (client.status === "wait") await client.connect();

    // 2-second timeout to avoid long latency if Redis connection is degraded
    const incrPromise = client.incr(key);
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("Redis operation timed out")), 2000)
    );

    const count = await Promise.race([incrPromise, timeoutPromise]);
    if (count === 1) await client.expire(key, WINDOW_SECONDS);
    return count <= MAX_MESSAGES_PER_WINDOW ? { allowed: true } : { allowed: false, reason: "limited" };
  } catch (error) {
    console.warn(
      "[RateLimit] Redis unavailable, using in-memory rate limiting fallback:",
      error instanceof Error ? error.message : error
    );
    return checkMemoryRateLimit(key);
  }
}
