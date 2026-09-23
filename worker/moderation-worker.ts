import "dotenv/config";
import { Worker, Job } from "bullmq";
import Redis from "ioredis";
import { MODERATION_QUEUE_NAME } from "../lib/queue";
import { processModerationJob } from "../lib/moderation";

const redisUrl = process.env.REDIS_URL;
if (!redisUrl) {
  console.error("REDIS_URL is not set. Worker cannot start.");
  process.exit(1);
}

const connection = new Redis(redisUrl, {
  maxRetriesPerRequest: null,
});

console.log(
  `[Moderation Worker] Connecting to Redis and listening on queue '${MODERATION_QUEUE_NAME}'...`,
);

const worker = new Worker(
  MODERATION_QUEUE_NAME,
  async (job: Job) => {
    console.log(`[Moderation Worker] Processing job ${job.id}:`, job.data);
    const { messageId, recipientId } = job.data;
    if (!messageId || !recipientId) {
      console.warn(`[Moderation Worker] Invalid job payload:`, job.data);
      return;
    }
    const success = await processModerationJob(messageId, recipientId);
    console.log(
      `[Moderation Worker] Finished job ${job.id} - Success: ${success}`,
    );
  },
  {
    connection,
    concurrency: 5,
  },
);

worker.on("completed", (job) => {
  console.log(`[Moderation Worker] Job ${job.id} completed.`);
});

worker.on("failed", (job, err) => {
  console.error(`[Moderation Worker] Job ${job?.id} failed with error:`, err);
});

async function shutdown() {
  console.log("[Moderation Worker] Shutting down gracefully...");
  await worker.close();
  connection.disconnect();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
