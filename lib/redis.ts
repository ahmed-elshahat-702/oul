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
        if (times > 3) {
          return null; // Stop retrying after 3 attempts
        }
        return Math.min(times * 100, 1000);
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

export const redis = globalThis.redisClient ?? createRedisClient();
if (redis) globalThis.redisClient = redis;

