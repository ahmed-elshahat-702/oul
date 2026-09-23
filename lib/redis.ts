import "server-only";
import Redis from "ioredis";

declare global {
  var redisClient: Redis | undefined;
}

function createRedisClient() {
  const url = process.env.REDIS_URL;
  if (!url) return null;
  return new Redis(url, {
    lazyConnect: true,
    enableOfflineQueue: false,
    maxRetriesPerRequest: 1,
  });
}

export const redis = globalThis.redisClient ?? createRedisClient();
if (redis) globalThis.redisClient = redis;
