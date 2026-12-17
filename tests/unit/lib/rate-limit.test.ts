import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { createHash } from "node:crypto";
import { FakeRedis, fakeRedis } from "@/tests/helpers/fake-redis";

const state = vi.hoisted(() => ({ client: null as FakeRedis | null }));

vi.mock("@/lib/redis", () => ({
  getRedisClient: () => state.client,
  get redis() {
    return state.client;
  },
}));

async function loadRateLimit() {
  vi.resetModules();
  return import("@/lib/rate-limit");
}

const sha = (s: string) => createHash("sha256").update(s).digest("hex");

describe("lib/rate-limit", () => {
  let warnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    fakeRedis.reset();
    state.client = fakeRedis;
    warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    warnSpy.mockRestore();
    state.client = null;
  });

  it("allows the first 5 messages, sets expiry once, then limits", async () => {
    const { checkMessageRateLimit } = await loadRateLimit();

    for (let i = 1; i <= 5; i++) {
      expect(await checkMessageRateLimit("fp1", "Alice")).toEqual({ allowed: true });
    }
    expect(fakeRedis.expire).toHaveBeenCalledTimes(1);
    expect(fakeRedis.expire).toHaveBeenCalledWith(expect.any(String), 3600);

    const limited = await checkMessageRateLimit("fp1", "Alice");
    expect(limited).toEqual({ allowed: false, reason: "limited" });
  });

  it("hashes the fingerprint and lowercased recipient into the Redis key", async () => {
    const { checkMessageRateLimit } = await loadRateLimit();

    await checkMessageRateLimit("raw-fingerprint", "MixedCaseUser");
    await checkMessageRateLimit("raw-fingerprint", "mixedcaseuser");

    const keys = fakeRedis.incr.mock.calls.map(([key]) => key as string);
    expect(keys[0]).toBe(
      `rate-limit:message:${sha("raw-fingerprint")}:${sha("mixedcaseuser")}`,
    );
    expect(keys[0]).not.toContain("raw-fingerprint");
    expect(keys[0]).not.toContain("mixedcaseuser");
    expect(keys[1]).toBe(keys[0]);
  });

  it("connects when the Redis client status is wait", async () => {
    fakeRedis.status = "wait";
    const { checkMessageRateLimit } = await loadRateLimit();

    expect(await checkMessageRateLimit("fp", "user")).toEqual({ allowed: true });
    expect(fakeRedis.connect).toHaveBeenCalledTimes(1);
  });

  it("when Redis is unavailable at construction, uses the in-memory fallback", async () => {
    state.client = null;
    const { checkMessageRateLimit } = await loadRateLimit();

    for (let i = 1; i <= 5; i++) {
      expect(await checkMessageRateLimit("fp", "user")).toEqual({ allowed: true });
    }
    expect(await checkMessageRateLimit("fp", "user")).toEqual({
      allowed: false,
      reason: "limited",
    });
  });

  it("falls back to memory when a Redis command throws", async () => {
    fakeRedis.failure = new Error("connection refused");
    const { checkMessageRateLimit } = await loadRateLimit();

    expect(await checkMessageRateLimit("fp", "user")).toEqual({ allowed: true });
    expect(warnSpy).toHaveBeenCalled();
  });

  it("falls back to memory when a Redis command times out", async () => {
    vi.useFakeTimers();
    fakeRedis.incr.mockImplementationOnce(() => new Promise<number>(() => {}));
    const { checkMessageRateLimit } = await loadRateLimit();

    const pending = checkMessageRateLimit("fp", "user");
    await vi.advanceTimersByTimeAsync(2100);
    expect(await pending).toEqual({ allowed: true });
    expect(warnSpy).toHaveBeenCalled();
  });

  it("tracks separate memory buckets per fingerprint/recipient after Redis failure", async () => {
    state.client = null;
    const { checkMessageRateLimit } = await loadRateLimit();

    for (let i = 1; i <= 5; i++) await checkMessageRateLimit("fp-a", "user");
    expect(await checkMessageRateLimit("fp-a", "user")).toEqual({
      allowed: false,
      reason: "limited",
    });
    expect(await checkMessageRateLimit("fp-b", "user")).toEqual({ allowed: true });
  });
});
