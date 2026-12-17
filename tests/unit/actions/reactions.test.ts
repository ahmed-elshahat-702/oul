import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { fakeRedis } from "@/tests/helpers/fake-redis";

const state = vi.hoisted(() => ({
  client: null as typeof fakeRedis | null,
  fingerprint: "fp-1",
}));

vi.mock("@/lib/redis", () => ({
  get redis() {
    return state.client;
  },
  getRedisClient: () => state.client,
}));
vi.mock("@/lib/fingerprint", () => ({
  getRequestFingerprint: vi.fn(async () => state.fingerprint),
}));

async function loadActions(client: typeof fakeRedis | null = fakeRedis) {
  vi.resetModules();
  state.client = client;
  return import("@/actions/reactions");
}

describe("actions/reactions", () => {
  let warnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    fakeRedis.reset();
    state.fingerprint = "fp-1";
    warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    state.client = null;
    warnSpy.mockRestore();
  });

  describe("addReactionAction", () => {
    it("rejects emojis outside the allowed set without touching redis", async () => {
      const { addReactionAction } = await loadActions();
      expect(await addReactionAction("m1", "😈")).toEqual({ success: false });
      expect(fakeRedis.incr).not.toHaveBeenCalled();
      expect(fakeRedis.hincrby).not.toHaveBeenCalled();
    });

    it("increments the hash, sets the rate-limit expiry once and returns parsed counts", async () => {
      const { addReactionAction } = await loadActions();

      expect(await addReactionAction("m1", "🔥")).toEqual({ success: true, counts: { "🔥": 1 } });
      expect(fakeRedis.expire).toHaveBeenCalledTimes(1);
      expect(fakeRedis.expire).toHaveBeenCalledWith("rate-limit:react:fp-1:m1", 60);

      expect(await addReactionAction("m1", "❤️")).toEqual({
        success: true,
        counts: { "🔥": 1, "❤️": 1 },
      });
      expect(fakeRedis.expire).toHaveBeenCalledTimes(1);
      expect(fakeRedis.hincrby).toHaveBeenLastCalledWith("reactions:m1", "❤️", 1);
    });

    it("blocks reactions after 25 per minute per fingerprint/message", async () => {
      const { addReactionAction } = await loadActions();
      for (let i = 0; i < 25; i++) {
        expect((await addReactionAction("m1", "🔥")).success).toBe(true);
      }
      expect(await addReactionAction("m1", "🔥")).toEqual({ success: false });
      expect(fakeRedis.hincrby).toHaveBeenCalledTimes(25);
    });

    it("skips rate limiting when no fingerprint is available", async () => {
      state.fingerprint = null as unknown as string;
      const { addReactionAction } = await loadActions();
      expect(await addReactionAction("m1", "😂")).toEqual({ success: true, counts: { "😂": 1 } });
      expect(fakeRedis.incr).not.toHaveBeenCalled();
    });

    it("falls back to in-memory counting when redis throws", async () => {
      fakeRedis.failure = new Error("offline");
      const { addReactionAction } = await loadActions();

      expect(await addReactionAction("m1", "🔥")).toEqual({ success: true, counts: { "🔥": 1 } });
      expect(await addReactionAction("m1", "🔥")).toEqual({ success: true, counts: { "🔥": 2 } });
      expect(warnSpy).toHaveBeenCalled();
    });

    it("uses in-memory counting when redis is not configured", async () => {
      const { addReactionAction } = await loadActions(null);
      expect(await addReactionAction("m1", "👏")).toEqual({ success: true, counts: { "👏": 1 } });
      expect(fakeRedis.incr).not.toHaveBeenCalled();
    });
  });

  describe("getReactionsAction", () => {
    it("reads counts from redis", async () => {
      await fakeRedis.hincrby("reactions:m1", "🔥", 2);
      const { getReactionsAction } = await loadActions();
      expect(await getReactionsAction("m1")).toEqual({ "🔥": 2 });
      expect(await getReactionsAction("missing")).toEqual({});
    });

    it("falls back to memory when redis throws", async () => {
      const mod = await loadActions();
      fakeRedis.failure = new Error("offline");
      await mod.addReactionAction("m1", "🔥");

      expect(await mod.getReactionsAction("m1")).toEqual({ "🔥": 1 });
      expect(warnSpy).toHaveBeenCalled();
    });

    it("returns memory counts when redis is absent", async () => {
      const mod = await loadActions(null);
      await mod.addReactionAction("m1", "😮");
      expect(await mod.getReactionsAction("m1")).toEqual({ "😮": 1 });
      expect(await mod.getReactionsAction("other")).toEqual({});
    });
  });

  describe("getMultipleReactionsAction", () => {
    it("batches redis hash reads via pipeline", async () => {
      await fakeRedis.hincrby("reactions:a", "🔥", 1);
      await fakeRedis.hincrby("reactions:b", "❤️", 2);
      const { getMultipleReactionsAction } = await loadActions();

      expect(await getMultipleReactionsAction(["a", "b", "c"])).toEqual({
        a: { "🔥": 1 },
        b: { "❤️": 2 },
        c: {},
      });
      expect(fakeRedis.pipeline).toHaveBeenCalledTimes(1);
    });

    it("returns an empty object for no ids", async () => {
      const { getMultipleReactionsAction } = await loadActions();
      expect(await getMultipleReactionsAction([])).toEqual({});
      expect(fakeRedis.pipeline).not.toHaveBeenCalled();
    });

    it("maps a pipeline command error entry to empty counts", async () => {
      const mod = await loadActions();
      fakeRedis.pipeline.mockImplementationOnce(() => {
        const chain = {
          hgetall: () => chain,
          exec: async () => [[new Error("op failed"), null]] as any,
        };
        return chain as any;
      });
      expect(await mod.getMultipleReactionsAction(["a"])).toEqual({ a: {} });
    });

    it("falls back to memory counts when the pipeline throws", async () => {
      const mod = await loadActions();
      fakeRedis.failure = new Error("offline");
      await mod.addReactionAction("m1", "🔥");

      expect(await mod.getMultipleReactionsAction(["m1", "none"])).toEqual({
        m1: { "🔥": 1 },
        none: {},
      });
      expect(warnSpy).toHaveBeenCalled();
    });

    it("reads memory counts when redis is absent", async () => {
      const mod = await loadActions(null);
      await mod.addReactionAction("m1", "🔥");
      expect(await mod.getMultipleReactionsAction(["m1"])).toEqual({ m1: { "🔥": 1 } });
    });
  });
});
