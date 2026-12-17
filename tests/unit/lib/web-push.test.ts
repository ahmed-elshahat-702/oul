import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { fakeDb } from "@/tests/helpers/fake-db";
import { makeUser } from "@/tests/helpers/fixtures";

const { vapidMock, notifyMock } = vi.hoisted(() => ({
  vapidMock: vi.fn(),
  notifyMock: vi.fn(),
}));

vi.mock("web-push", () => ({
  default: {
    setVapidDetails: vapidMock,
    sendNotification: notifyMock,
  },
}));
vi.mock("@/prisma/db", () => ({ db: fakeDb.db }));

type WebPushModule = typeof import("@/lib/web-push");

async function loadModule(opts: { withKeys?: boolean } = {}): Promise<WebPushModule> {
  if (opts.withKeys !== false) {
    vi.stubEnv("NEXT_PUBLIC_VAPID_PUBLIC_KEY", "pub-key");
    vi.stubEnv("VAPID_PRIVATE_KEY", "priv-key");
  } else {
    vi.stubEnv("NEXT_PUBLIC_VAPID_PUBLIC_KEY", "");
    vi.stubEnv("VAPID_PRIVATE_KEY", "");
  }
  vi.resetModules();
  return import("@/lib/web-push");
}

const subscription = {
  endpoint: "https://push.example/abc",
  keys: { p256dh: "p256", auth: "auth" },
};

describe("lib/web-push", () => {
  let warnSpy: ReturnType<typeof vi.spyOn>;
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    fakeDb.reset();
    vapidMock.mockReset();
    notifyMock.mockReset();
    delete (globalThis as Record<string, unknown>).redisClient;
    vi.stubEnv("VAPID_SUBJECT", "");
    warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    warnSpy.mockRestore();
    errorSpy.mockRestore();
  });

  it("warns and disables sending when VAPID keys are missing", async () => {
    const mod = await loadModule({ withKeys: false });
    expect(vapidMock).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining("VAPID keys are missing"));

    const result = await mod.sendWebPush(subscription, { title: "t", body: "b" });
    expect(result).toEqual({
      success: false,
      shouldRemove: false,
      error: "VAPID keys not configured",
    });
    expect(notifyMock).not.toHaveBeenCalled();
  });

  it("configures VAPID details when keys exist", async () => {
    await loadModule();
    expect(vapidMock).toHaveBeenCalledWith("mailto:support@oul.app", "pub-key", "priv-key");
  });

  it("respects VAPID_SUBJECT when provided", async () => {
    vi.stubEnv("VAPID_SUBJECT", "mailto:admin@oul.app");
    await loadModule();
    expect(vapidMock).toHaveBeenCalledWith("mailto:admin@oul.app", "pub-key", "priv-key");
  });

  it("sends payload with defaults and reports success", async () => {
    const mod = await loadModule();
    notifyMock.mockResolvedValue({});

    const result = await mod.sendWebPush(subscription, { title: "Hi", body: "There" });

    expect(result).toEqual({ success: true, shouldRemove: false });
    expect(notifyMock).toHaveBeenCalledWith(
      { endpoint: subscription.endpoint, keys: subscription.keys },
      JSON.stringify({
        title: "Hi",
        body: "There",
        icon: "/web-app-manifest-192x192.png",
        badge: "/web-app-manifest-192x192.png",
        url: "/inbox",
        dir: "auto",
      }),
    );
  });

  it("allows payload overrides", async () => {
    const mod = await loadModule();
    notifyMock.mockResolvedValue({});

    await mod.sendWebPush(subscription, {
      title: "T",
      body: "B",
      icon: "/i.png",
      badge: "/b.png",
      url: "/settings",
      dir: "rtl",
    });

    const sent = JSON.parse(notifyMock.mock.calls[0][1]);
    expect(sent).toMatchObject({ icon: "/i.png", badge: "/b.png", url: "/settings", dir: "rtl" });
  });

  it("marks 404 and 410 responses for removal", async () => {
    const mod = await loadModule();
    for (const statusCode of [404, 410]) {
      notifyMock.mockRejectedValueOnce({ statusCode });
      expect(await mod.sendWebPush(subscription, { title: "t", body: "b" })).toEqual({
        success: false,
        shouldRemove: true,
        error: { statusCode },
      });
    }
  });

  it("keeps other push errors without flagging removal", async () => {
    const mod = await loadModule();
    notifyMock.mockRejectedValueOnce({ statusCode: 500 });
    const result = await mod.sendWebPush(subscription, { title: "t", body: "b" });
    expect(result).toEqual({ success: false, shouldRemove: false, error: { statusCode: 500 } });
    expect(errorSpy).toHaveBeenCalled();
  });

  describe("sendPushToUser", () => {
    const subA = { endpoint: "https://push/a", keys: { p256dh: "a", auth: "a" } };
    const subB = { endpoint: "https://push/b", keys: { p256dh: "b", auth: "b" } };

    it("returns zeros when the user is missing", async () => {
      const mod = await loadModule();
      expect(await mod.sendPushToUser("nope", { title: "t", body: "b" })).toEqual({
        sent: 0,
        failed: 0,
      });
      expect(notifyMock).not.toHaveBeenCalled();
    });

    it("does not send when pushNotifications is disabled", async () => {
      const mod = await loadModule();
      fakeDb.seed("User", [
        makeUser({
          id: "u1",
          privacySettings: { pushNotifications: false, pushSubscriptions: [subA] },
        }),
      ]);

      expect(await mod.sendPushToUser("u1", { title: "t", body: "b" })).toEqual({
        sent: 0,
        failed: 0,
      });
      expect(notifyMock).not.toHaveBeenCalled();
    });

    it("returns zeros when there are no subscriptions", async () => {
      const mod = await loadModule();
      fakeDb.seed("User", [makeUser({ id: "u1", privacySettings: { pushNotifications: true } })]);
      expect(await mod.sendPushToUser("u1", { title: "t", body: "b" })).toEqual({
        sent: 0,
        failed: 0,
      });
    });

    it("sends to all subscriptions and reports success", async () => {
      const mod = await loadModule();
      notifyMock.mockResolvedValue({});
      fakeDb.seed("User", [
        makeUser({
          id: "u1",
          privacySettings: { pushNotifications: true, pushSubscriptions: [subA, subB] },
        }),
      ]);

      expect(await mod.sendPushToUser("u1", { title: "t", body: "b" })).toEqual({
        sent: 2,
        failed: 0,
      });
      expect(notifyMock).toHaveBeenCalledTimes(2);
    });

    it("prunes expired endpoints (410/404) and keeps remaining subscriptions", async () => {
      const mod = await loadModule();
      notifyMock
        .mockResolvedValueOnce({})
        .mockRejectedValueOnce({ statusCode: 410 });
      fakeDb.seed("User", [
        makeUser({
          id: "u1",
          privacySettings: {
            pushNotifications: true,
            pushSubscriptions: [subA, subB],
            theme: "sunset",
          },
        }),
      ]);

      expect(await mod.sendPushToUser("u1", { title: "t", body: "b" })).toEqual({
        sent: 1,
        failed: 1,
      });
      const stored = fakeDb.rows("User")[0];
      expect(stored.privacySettings).toMatchObject({
        theme: "sunset",
        pushNotifications: true,
        pushSubscriptions: [subA],
      });
    });

    it("disables pushNotifications when all subscriptions are removed", async () => {
      const mod = await loadModule();
      notifyMock.mockRejectedValue({ statusCode: 404 });
      fakeDb.seed("User", [
        makeUser({
          id: "u1",
          privacySettings: { pushNotifications: true, pushSubscriptions: [subA] },
        }),
      ]);

      expect(await mod.sendPushToUser("u1", { title: "t", body: "b" })).toEqual({
        sent: 0,
        failed: 1,
      });
      const stored = fakeDb.rows("User")[0];
      expect(stored.privacySettings).toMatchObject({
        pushNotifications: false,
        pushSubscriptions: [],
      });
    });

    it("does not prune endpoints on transient errors", async () => {
      const mod = await loadModule();
      notifyMock.mockRejectedValue({ statusCode: 503 });
      fakeDb.seed("User", [
        makeUser({
          id: "u1",
          privacySettings: { pushNotifications: true, pushSubscriptions: [subA] },
        }),
      ]);

      expect(await mod.sendPushToUser("u1", { title: "t", body: "b" })).toEqual({
        sent: 0,
        failed: 1,
      });
      expect(fakeDb.calls.filter((c) => c.method === "update")).toHaveLength(0);
    });

    it("catches unexpected failures and returns zeros", async () => {
      const mod = await loadModule();
      fakeDb.failNext("User", "first", new Error("db down"));
      expect(await mod.sendPushToUser("u1", { title: "t", body: "b" })).toEqual({
        sent: 0,
        failed: 0,
      });
      expect(errorSpy).toHaveBeenCalled();
    });
  });
});
