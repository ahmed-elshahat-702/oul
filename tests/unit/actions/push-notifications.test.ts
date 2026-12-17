import { describe, expect, it, vi, beforeEach } from "vitest";
import { fakeDb } from "@/tests/helpers/fake-db";
import { makeSession, makeUser } from "@/tests/helpers/fixtures";

const m = vi.hoisted(() => ({
  auth: vi.fn(),
  sendPushToUser: vi.fn(),
}));

vi.mock("@/prisma/db", () => ({ db: fakeDb.db }));
vi.mock("@/auth", () => ({ auth: m.auth }));
vi.mock("@/lib/web-push", () => ({
  sendPushToUser: m.sendPushToUser,
  sendWebPush: vi.fn(),
}));

import {
  removeSubscription,
  saveSubscription,
  sendPushToUser,
  sendTestNotificationAction,
  togglePushNotifications,
} from "@/actions/push-notifications";

const existingSub = {
  endpoint: "https://push/a",
  keys: { p256dh: "p-a", auth: "a-a" },
  createdAt: "2026-01-01T00:00:00.000Z",
  userAgent: "UA",
};

const newSub = {
  endpoint: "https://push/b",
  keys: { p256dh: "p-b", auth: "a-b" },
};

describe("actions/push-notifications", () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    fakeDb.reset();
    m.auth.mockReset();
    m.sendPushToUser.mockReset();
    m.auth.mockResolvedValue(makeSession({ id: "u1" }));
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("re-exports sendPushToUser from lib/web-push", () => {
    expect(sendPushToUser).toBe(m.sendPushToUser);
  });

  describe("saveSubscription", () => {
    beforeEach(() => {
      fakeDb.seed("User", [
        makeUser({
          id: "u1",
          privacySettings: {
            pushNotifications: false,
            pushSubscriptions: [existingSub],
            theme: "night",
          },
        }),
      ]);
    });

    it("requires authentication", async () => {
      m.auth.mockResolvedValue(null);
      expect(await saveSubscription(newSub)).toEqual({
        success: false,
        error: "unauthorized",
      });
    });

    it("validates the subscription payload", async () => {
      expect(await saveSubscription(null as never)).toEqual({
        success: false,
        error: "invalidSubscription",
      });
      expect(
        await saveSubscription({ endpoint: "", keys: { p256dh: "x", auth: "y" } }),
      ).toEqual({ success: false, error: "invalidSubscription" });
      expect(
        await saveSubscription({ endpoint: "https://push/x", keys: { p256dh: "", auth: "y" } }),
      ).toEqual({ success: false, error: "invalidSubscription" });
      expect(
        await saveSubscription({
          endpoint: "https://push/x",
          keys: { p256dh: "x", auth: "" },
        }),
      ).toEqual({ success: false, error: "invalidSubscription" });
    });

    it("returns userNotFound when the profile is missing", async () => {
      fakeDb.reset();
      expect(await saveSubscription(newSub)).toEqual({
        success: false,
        error: "userNotFound",
      });
    });

    it("adds a new subscription, enables push and preserves privacy settings", async () => {
      const result = await saveSubscription(newSub, "TestBrowser/1.0");
      expect(result).toEqual({ success: true });

      const privacy = fakeDb.rows("User")[0].privacySettings;
      expect(privacy.theme).toBe("night");
      expect(privacy.pushNotifications).toBe(true);
      expect(privacy.pushSubscriptions).toHaveLength(2);
      expect(privacy.pushSubscriptions[1]).toMatchObject({
        endpoint: "https://push/b",
        keys: { p256dh: "p-b", auth: "a-b" },
        userAgent: "TestBrowser/1.0",
        createdAt: expect.any(String),
      });
    });

    it("defaults userAgent to unknown and replaces an existing endpoint without duplicates", async () => {
      await saveSubscription({ ...newSub, endpoint: "https://push/a", keys: { p256dh: "new", auth: "new" } });

      const subs = fakeDb.rows("User")[0].privacySettings.pushSubscriptions;
      expect(subs).toHaveLength(1);
      expect(subs[0]).toMatchObject({
        endpoint: "https://push/a",
        keys: { p256dh: "new", auth: "new" },
        userAgent: "unknown",
      });
    });

    it("returns serverError when saving throws", async () => {
      fakeDb.failNext("User", "update", new Error("db down"));
      expect(await saveSubscription(newSub)).toEqual({
        success: false,
        error: "serverError",
      });
      expect(errorSpy).toHaveBeenCalled();
    });
  });

  describe("removeSubscription", () => {
    beforeEach(() => {
      fakeDb.seed("User", [
        makeUser({
          id: "u1",
          privacySettings: {
            pushNotifications: true,
            pushSubscriptions: [existingSub, { ...existingSub, endpoint: "https://push/b" }],
          },
        }),
      ]);
    });

    it("requires authentication and a valid endpoint", async () => {
      m.auth.mockResolvedValue(null);
      expect(await removeSubscription("https://push/a")).toEqual({
        success: false,
        error: "unauthorized",
      });

      m.auth.mockResolvedValue(makeSession({ id: "u1" }));
      expect(await removeSubscription("")).toEqual({
        success: false,
        error: "invalidEndpoint",
      });
    });

    it("returns userNotFound when the profile is missing", async () => {
      fakeDb.reset();
      expect(await removeSubscription("https://push/a")).toEqual({
        success: false,
        error: "userNotFound",
      });
    });

    it("removes one endpoint while keeping push enabled when others remain", async () => {
      expect(await removeSubscription("https://push/a")).toEqual({ success: true });
      const privacy = fakeDb.rows("User")[0].privacySettings;
      expect(privacy.pushSubscriptions).toHaveLength(1);
      expect(privacy.pushSubscriptions[0].endpoint).toBe("https://push/b");
      expect(privacy.pushNotifications).toBe(true);
    });

    it("disables push when the last subscription is removed", async () => {
      await removeSubscription("https://push/a");
      await removeSubscription("https://push/b");
      const privacy = fakeDb.rows("User")[0].privacySettings;
      expect(privacy.pushSubscriptions).toEqual([]);
      expect(privacy.pushNotifications).toBe(false);
    });

    it("returns serverError when removing throws", async () => {
      fakeDb.failNext("User", "update", new Error("db down"));
      expect(await removeSubscription("https://push/a")).toEqual({
        success: false,
        error: "serverError",
      });
    });
  });

  describe("togglePushNotifications", () => {
    beforeEach(() => {
      fakeDb.seed("User", [
        makeUser({ id: "u1", privacySettings: { theme: "x", pushNotifications: false } }),
      ]);
    });

    it("requires auth, then user", async () => {
      m.auth.mockResolvedValue(null);
      expect(await togglePushNotifications(true)).toEqual({
        success: false,
        error: "unauthorized",
      });
      fakeDb.reset();
      m.auth.mockResolvedValue(makeSession({ id: "u1" }));
      expect(await togglePushNotifications(true)).toEqual({
        success: false,
        error: "userNotFound",
      });
    });

    it("toggles and preserves other privacy settings", async () => {
      expect(await togglePushNotifications(true)).toEqual({ success: true });
      expect(fakeDb.rows("User")[0].privacySettings).toEqual({
        theme: "x",
        pushNotifications: true,
      });

      expect(await togglePushNotifications(false)).toEqual({ success: true });
      expect(fakeDb.rows("User")[0].privacySettings.pushNotifications).toBe(false);
    });

    it("returns serverError when updating throws", async () => {
      fakeDb.failNext("User", "update", new Error("db down"));
      expect(await togglePushNotifications(true)).toEqual({
        success: false,
        error: "serverError",
      });
      expect(errorSpy).toHaveBeenCalled();
    });
  });

  describe("sendTestNotificationAction", () => {
    it("requires authentication", async () => {
      m.auth.mockResolvedValue(null);
      expect(await sendTestNotificationAction()).toEqual({
        success: false,
        sentCount: 0,
        error: "unauthorized",
      });
      expect(m.sendPushToUser).not.toHaveBeenCalled();
    });

    it("sends a test notification and returns the sent count", async () => {
      m.sendPushToUser.mockResolvedValue({ sent: 2, failed: 0 });
      expect(await sendTestNotificationAction()).toEqual({ success: true, sentCount: 2 });
      expect(m.sendPushToUser).toHaveBeenCalledWith("u1", {
        title: "إشعار تجريبي من قول 🔔",
        body: "تهانينا! الإشعارات الفورية تعمل بنجاح على جهازك.",
        url: "/settings",
      });
    });

    it("returns serverError when sending throws", async () => {
      m.sendPushToUser.mockRejectedValue(new Error("boom"));
      expect(await sendTestNotificationAction()).toEqual({
        success: false,
        sentCount: 0,
        error: "serverError",
      });
      expect(errorSpy).toHaveBeenCalled();
    });
  });
});
