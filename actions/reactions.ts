"use server";

import { ALLOWED_EMOJIS } from "@/lib/constants";
import { redis } from "@/lib/redis";
import { getRequestFingerprint } from "@/lib/fingerprint";

export type AllowedEmoji = (typeof ALLOWED_EMOJIS)[number];

export type ReactionCounts = Record<string, number>;

// In-memory fallback if Redis is offline
const memoryReactionCache = new Map<string, ReactionCounts>();

export async function addReactionAction(
  messageId: string,
  emoji: string,
): Promise<{ success: boolean; counts?: ReactionCounts }> {
  if (!ALLOWED_EMOJIS.includes(emoji as AllowedEmoji)) {
    return { success: false };
  }

  try {
    if (redis) {
      // Rate limiting: max 25 reactions per minute per fingerprint
      const fingerprint = await getRequestFingerprint();
      if (fingerprint) {
        const rateLimitKey = `rate-limit:react:${fingerprint}:${messageId}`;
        const count = await redis.incr(rateLimitKey);
        if (count === 1) {
          await redis.expire(rateLimitKey, 60);
        }
        if (count > 25) {
          return { success: false };
        }
      }

      await redis.hincrby(`reactions:${messageId}`, emoji, 1);
      const raw = await redis.hgetall(`reactions:${messageId}`);
      const counts: ReactionCounts = {};
      for (const [k, v] of Object.entries(raw)) {
        counts[k] = parseInt(v, 10) || 0;
      }
      return { success: true, counts };
    }
  } catch (err) {
    console.warn("[Reactions] Redis offline, using memory fallback:", err);
  }

  // Memory fallback
  const current = memoryReactionCache.get(messageId) || {};
  current[emoji] = (current[emoji] || 0) + 1;
  memoryReactionCache.set(messageId, current);

  return { success: true, counts: current };
}

export async function getReactionsAction(
  messageId: string,
): Promise<ReactionCounts> {
  try {
    if (redis) {
      const raw = await redis.hgetall(`reactions:${messageId}`);
      const counts: ReactionCounts = {};
      for (const [k, v] of Object.entries(raw)) {
        counts[k] = parseInt(v, 10) || 0;
      }
      return counts;
    }
  } catch (err) {
    console.warn("[Reactions] Redis fetch error:", err);
  }

  return memoryReactionCache.get(messageId) || {};
}

export async function getMultipleReactionsAction(
  messageIds: string[],
): Promise<Record<string, ReactionCounts>> {
  const result: Record<string, ReactionCounts> = {};

  try {
    if (redis && messageIds.length > 0) {
      const pipeline = redis.pipeline();
      for (const id of messageIds) {
        pipeline.hgetall(`reactions:${id}`);
      }
      const responses = await pipeline.exec();
      if (responses) {
        responses.forEach((res, index) => {
          const id = messageIds[index];
          if (!res[0] && res[1]) {
            const raw = res[1] as Record<string, string>;
            const counts: ReactionCounts = {};
            for (const [k, v] of Object.entries(raw)) {
              counts[k] = parseInt(v, 10) || 0;
            }
            result[id] = counts;
          } else {
            result[id] = {};
          }
        });
        return result;
      }
    }
  } catch (err) {
    console.warn("[Reactions] Redis batch fetch error:", err);
  }

  for (const id of messageIds) {
    result[id] = memoryReactionCache.get(id) || {};
  }
  return result;
}
