import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";

const mocks = vi.hoisted(() => {
  const add = vi.fn();
  const queueInstances: any[] = [];
  const redisInstances: any[] = [];
  const Queue = vi.fn(function (this: any, name: string, opts: any) {
    this.name = name;
    this.opts = opts;
    this.add = add;
    queueInstances.push(this);
  });
  const Redis = vi.fn(function (this: any, url: string, opts: any) {
    this.url = url;
    this.opts = opts;
    this.on = vi.fn();
    redisInstances.push(this);
  });
  return { add, queueInstances, redisInstances, Queue, Redis };
});

vi.mock("bullmq", () => ({ Queue: mocks.Queue }));
vi.mock("ioredis", () => ({ default: mocks.Redis }));

import {
  enqueueModerationJob,
  getBullMQRedisConnection,
  getModerationQueue,
  MODERATION_QUEUE_NAME,
} from "@/lib/queue";

describe("lib/queue", () => {
  let warnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.stubEnv("REDIS_URL", "");
    mocks.add.mockReset();
    mocks.Queue.mockClear();
    mocks.Redis.mockClear();
    mocks.queueInstances.length = 0;
    mocks.redisInstances.length = 0;
    warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    warnSpy.mockRestore();
  });

  it("returns null / false when REDIS_URL is not set", async () => {
    expect(getBullMQRedisConnection()).toBeNull();
    expect(getModerationQueue()).toBeNull();
    expect(await enqueueModerationJob("m1", "r1")).toBe(false);
    expect(mocks.Redis).not.toHaveBeenCalled();
    expect(mocks.Queue).not.toHaveBeenCalled();
  });

  it("creates and caches a dedicated BullMQ Redis connection", () => {
    vi.stubEnv("REDIS_URL", "redis://localhost:6379");
    const first = getBullMQRedisConnection();
    const second = getBullMQRedisConnection();

    expect(first).not.toBeNull();
    expect(second).toBe(first);
    expect(mocks.Redis).toHaveBeenCalledTimes(1);
    expect(mocks.redisInstances[0]).toMatchObject({
      url: "redis://localhost:6379",
      opts: { lazyConnect: true, enableOfflineQueue: false, maxRetriesPerRequest: null },
    });
    expect(mocks.redisInstances[0].on).toHaveBeenCalledWith("error", expect.any(Function));
  });

  it("creates and caches the moderation queue with retry defaults", () => {
    vi.stubEnv("REDIS_URL", "redis://localhost:6379");
    const first = getModerationQueue();
    const second = getModerationQueue();

    expect(first).not.toBeNull();
    expect(second).toBe(first);
    expect(MODERATION_QUEUE_NAME).toBe("moderation-queue");
    expect(mocks.Queue).toHaveBeenCalledTimes(1);
    expect(mocks.queueInstances[0]).toMatchObject({
      name: "moderation-queue",
      opts: {
        connection: getBullMQRedisConnection(),
        defaultJobOptions: {
          attempts: 3,
          backoff: { type: "exponential", delay: 1000 },
          removeOnComplete: true,
          removeOnFail: 100,
        },
      },
    });
  });

  it("enqueues a moderation job and returns true", async () => {
    vi.stubEnv("REDIS_URL", "redis://localhost:6379");
    mocks.add.mockResolvedValue({ id: "job-1" });

    expect(await enqueueModerationJob("m1", "r1")).toBe(true);
    expect(mocks.add).toHaveBeenCalledWith("moderate-message", {
      messageId: "m1",
      recipientId: "r1",
    });
  });

  it("returns false when enqueueing fails", async () => {
    vi.stubEnv("REDIS_URL", "redis://localhost:6379");
    mocks.add.mockRejectedValue(new Error("redis down"));

    expect(await enqueueModerationJob("m1", "r1")).toBe(false);
    expect(warnSpy).toHaveBeenCalled();
  });
});
