import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";

const mocks = vi.hoisted(() => {
  const state = { failNext: false };
  const instances: any[] = [];
  const Redis = vi.fn(function (this: any, url: string, opts: any) {
    if (state.failNext) {
      state.failNext = false;
      throw new Error("invalid redis url");
    }
    this.url = url;
    this.opts = opts;
    this.status = "connecting";
    this.on = vi.fn();
    instances.push(this);
  });
  return { state, instances, Redis };
});

vi.mock("ioredis", () => ({ default: mocks.Redis }));

async function loadModule() {
  vi.resetModules();
  return import("@/lib/redis");
}

describe("lib/redis", () => {
  let warnSpy: ReturnType<typeof vi.spyOn>;
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    delete (globalThis as Record<string, unknown>).redisClient;
    vi.stubEnv("REDIS_URL", "");
    mocks.state.failNext = false;
    mocks.Redis.mockClear();
    mocks.instances.length = 0;
    warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    warnSpy.mockRestore();
    errorSpy.mockRestore();
  });

  it("creates no client when REDIS_URL is absent", async () => {
    const mod = await loadModule();
    expect(mod.redis).toBeNull();
    expect(mod.getRedisClient()).toBeNull();
    expect(mocks.Redis).not.toHaveBeenCalled();
  });

  it("creates a client with retry and offline queue settings and caches it globally", async () => {
    vi.stubEnv("REDIS_URL", "redis://localhost:6379");
    const mod = await loadModule();

    expect(mod.redis).toBe(mocks.instances[0]);
    expect((globalThis as Record<string, unknown>).redisClient).toBe(mocks.instances[0]);
    expect(mocks.instances[0].opts).toMatchObject({
      maxRetriesPerRequest: 3,
      connectTimeout: 5000,
      enableOfflineQueue: true,
    });
    expect(mod.getRedisClient()).toBe(mod.redis);
    expect(mocks.Redis).toHaveBeenCalledTimes(1);
  });

  it("caps retry backoff at 3 seconds", async () => {
    vi.stubEnv("REDIS_URL", "redis://localhost:6379");
    await loadModule();
    const retryStrategy = mocks.instances[0].opts.retryStrategy as (times: number) => number;
    expect(retryStrategy(1)).toBe(200);
    expect(retryStrategy(10)).toBe(2000);
    expect(retryStrategy(100)).toBe(3000);
  });

  it("logs Redis client errors via the error handler", async () => {
    vi.stubEnv("REDIS_URL", "redis://localhost:6379");
    await loadModule();
    const handler = mocks.instances[0].on.mock.calls[0][1] as (err: Error) => void;
    handler(new Error("connection reset"));
    expect(warnSpy).toHaveBeenCalledWith("[Redis] Client warning:", "connection reset");
  });

  it("returns null and logs when client construction throws", async () => {
    vi.stubEnv("REDIS_URL", "redis://localhost:6379");
    mocks.state.failNext = true;
    const mod = await loadModule();

    expect(mod.redis).toBeNull();
    expect(errorSpy).toHaveBeenCalled();

    mocks.state.failNext = true;
    expect(mod.getRedisClient()).toBeNull();
  });

  it("replaces a global client whose status is ended", async () => {
    vi.stubEnv("REDIS_URL", "redis://localhost:6379");
    delete (globalThis as Record<string, unknown>).redisClient;
    const mod = await loadModule();
    const first = mod.getRedisClient();
    expect(first).toBe(mocks.instances[0]);

    mocks.instances[0].status = "end";
    const replacement = mod.getRedisClient();
    expect(replacement).not.toBe(mocks.instances[0]);
    expect(mocks.instances).toHaveLength(2);
    expect((globalThis as Record<string, unknown>).redisClient).toBe(replacement);
  });
});
