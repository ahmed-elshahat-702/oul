import "server-only";
import { Queue } from "bullmq";
import Redis from "ioredis";

export const MODERATION_QUEUE_NAME = "moderation-queue";

declare global {
  var bullmqRedisConnection: Redis | undefined;
  var moderationQueue: Queue | undefined;
}

export function getBullMQRedisConnection(): Redis | null {
  const url = process.env.REDIS_URL;
  if (!url) return null;
  if (!globalThis.bullmqRedisConnection) {
    const conn = new Redis(url, {
      lazyConnect: true,
      enableOfflineQueue: false,
      maxRetriesPerRequest: null, // Required by BullMQ
    });
    conn.on("error", (err) => {
      console.warn("[BullMQ Redis] Connection warning:", err.message);
    });
    globalThis.bullmqRedisConnection = conn;
  }
  return globalThis.bullmqRedisConnection;
}

export function getModerationQueue(): Queue | null {
  const connection = getBullMQRedisConnection();
  if (!connection) return null;

  if (!globalThis.moderationQueue) {
    globalThis.moderationQueue = new Queue(MODERATION_QUEUE_NAME, {
      connection,
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: "exponential",
          delay: 1000,
        },
        removeOnComplete: true,
        removeOnFail: 100,
      },
    });
  }
  return globalThis.moderationQueue;
}

export async function enqueueModerationJob(
  messageId: string,
  recipientId: string,
) {
  try {
    const queue = getModerationQueue();
    if (!queue) return false;
    await queue.add("moderate-message", { messageId, recipientId });
    return true;
  } catch (error) {
    console.warn("Failed to enqueue moderation job to BullMQ:", error);
    return false;
  }
}
