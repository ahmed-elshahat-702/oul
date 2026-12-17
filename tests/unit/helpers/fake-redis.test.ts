import { describe, expect, it, beforeEach } from "vitest";
import { fakeRedis } from "@/tests/helpers/fake-redis";

describe("FakeRedis", () => {
  beforeEach(() => {
    fakeRedis.reset();
  });

  it("increments counters and expires keys", async () => {
    expect(await fakeRedis.incr("k")).toBe(1);
    expect(await fakeRedis.incr("k")).toBe(2);
    expect(await fakeRedis.expire("k", 60)).toBe(1);
  });

  it("stores and reads string values", async () => {
    expect(await fakeRedis.get("missing")).toBeNull();
    await fakeRedis.set("key", "value", "EX", 30);
    expect(await fakeRedis.get("key")).toBe("value");
  });

  it("increments hash fields and reads them all", async () => {
    await fakeRedis.hincrby("reactions:m1", "🔥", 1);
    await fakeRedis.hincrby("reactions:m1", "🔥", 2);
    await fakeRedis.hincrby("reactions:m1", "❤️", 1);

    expect(await fakeRedis.hgetall("reactions:m1")).toEqual({ "🔥": "3", "❤️": "1" });
    expect(await fakeRedis.hgetall("reactions:none")).toEqual({});
  });

  it("executes batched hgetall via pipeline", async () => {
    await fakeRedis.hincrby("reactions:a", "🔥", 1);
    await fakeRedis.hincrby("reactions:b", "❤️", 2);

    const results = await fakeRedis.pipeline()
      .hgetall("reactions:a")
      .hgetall("reactions:b")
      .hgetall("reactions:c")
      .exec();

    expect(results).toEqual([
      [null, { "🔥": "1" }],
      [null, { "❤️": "2" }],
      [null, {}],
    ]);
  });

  it("throws when configured to fail", async () => {
    fakeRedis.failure = new Error("offline");
    await expect(fakeRedis.incr("k")).rejects.toThrow("offline");
    await expect(fakeRedis.get("k")).rejects.toThrow("offline");
    await expect(fakeRedis.hgetall("h")).rejects.toThrow("offline");

    fakeRedis.reset();
    await expect(fakeRedis.incr("k")).resolves.toBe(1);
  });
});
