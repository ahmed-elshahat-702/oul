import "server-only";
import Redis from "ioredis";

declare global {
  var redisClient: Redis | undefined;
}

function createRedisClient() {
  const url = process.env.REDIS_URL;
  if (!url) return null;

  try {
    const client = new Redis(url, {
      maxRetriesPerRequest: 3,
      connectTimeout: 5000,
      enableOfflineQueue: true,
      retryStrategy(times) {
        // Reconnect with backoff up to 3 seconds instead of terminating after 3 attempts
        return Math.min(times * 200, 3000);
      },
    });

    client.on("error", (err) => {
      console.warn("[Redis] Client warning:", err.message);
    });

    return client;
  } catch (error) {
    console.error("[Redis] Initialization error:", error);
    return null;
  }
}

export function getRedisClient(): Redis | null {
  if (globalThis.redisClient && globalThis.redisClient.status !== "end") {
    return globalThis.redisClient;
  }
  const client = createRedisClient();
  if (client) globalThis.redisClient = client;
  return client;
}

export const redis = globalThis.redisClient ?? createRedisClient();
if (redis) globalThis.redisClient = redis;

