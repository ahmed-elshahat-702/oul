import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { fakeDb } from "@/tests/helpers/fake-db";
import { fakeRedis } from "@/tests/helpers/fake-redis";
import { makeMessage } from "@/tests/helpers/fixtures";

const { headersGet } = vi.hoisted(() => ({ headersGet: vi.fn() }));

vi.mock("next/headers", () => ({
  headers: vi.fn(async () => ({ get: headersGet })),
}));
vi.mock("@/prisma/db", () => ({ db: fakeDb.db }));
vi.mock("@/lib/redis", () => ({ redis: fakeRedis }));

import {
  captureAndSaveClues,
  formatCountrySafe,
  getMessageClues,
  getTimeOfDayCategory,
  parseUserAgentSafe,
} from "@/lib/clues";

describe("lib/clues — pure helpers", () => {
  describe("parseUserAgentSafe", () => {
    it.each([
      ["Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)", "iPhone 📱"],
      ["Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)", "iPad 📟"],
      ["Mozilla/5.0 (Linux; Android 14; Pixel 8)", "هاتف Android 📱"],
      ["Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0)", "جهاز Mac 💻"],
      ["Mozilla/5.0 (Windows NT 10.0; Win64; x64)", "كمبيوتر Windows 🖥️"],
      ["Mozilla/5.0 (X11; Linux x86_64)", "نظام Linux 🐧"],
      ["UnknownAgent", "جهاز ذكي"],
    ])("detects device for %s", (ua, device) => {
      expect(parseUserAgentSafe(ua).device).toBe(device);
    });

    it.each([
      ["Mozilla/5.0 (Windows NT 10.0) Chrome/120.0 Safari/537.36 Edg/120.0", "Microsoft Edge"],
      ["Mozilla/5.0 (Windows NT 10.0) Chrome/120.0 Safari/537.36", "Google Chrome"],
      ["Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) CriOS/120.0 Mobile/15E148 Safari/604.1", "Google Chrome"],
      ["Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) Version/17.0 Safari/605.1.15", "Apple Safari"],
      ["Mozilla/5.0 (Windows NT 10.0; rv:121.0) Gecko/20100101 Firefox/121.0", "Mozilla Firefox"],
      ["Mozilla/5.0 (iPhone) FxiOS/121.0 Mobile/15E148 Safari/605.1.15", "Apple Safari"],
      ["UnknownAgent", "متصفح ويب"],
    ])("detects browser for %s", (ua, browser) => {
      expect(parseUserAgentSafe(ua).browser).toBe(browser);
    });
  });

  it("maps hours to time-of-day categories", () => {
    expect(getTimeOfDayCategory(0)).toContain("منتصف الليل");
    expect(getTimeOfDayCategory(4)).toContain("منتصف الليل");
    expect(getTimeOfDayCategory(5)).toContain("الصباح");
    expect(getTimeOfDayCategory(11)).toContain("الصباح");
    expect(getTimeOfDayCategory(12)).toContain("الظهيرة");
    expect(getTimeOfDayCategory(16)).toContain("الظهيرة");
    expect(getTimeOfDayCategory(17)).toContain("المساء");
    expect(getTimeOfDayCategory(20)).toContain("المساء");
    expect(getTimeOfDayCategory(21)).toContain("أواخر الليل");
    expect(getTimeOfDayCategory(23)).toContain("أواخر الليل");
  });

  it("formats country codes with flags and fallbacks", () => {
    expect(formatCountrySafe(null)).toBe("غير محدد 🌍");
    expect(formatCountrySafe("")).toBe("غير محدد 🌍");
    expect(formatCountrySafe("eg")).toBe("مصر 🇪🇬");
    expect(formatCountrySafe("SA")).toBe("السعودية 🇸🇦");
    expect(formatCountrySafe("ZZ")).toBe("ZZ 🌍");
  });
});

describe("lib/clues — capture and retrieval", () => {
  let warnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    fakeDb.reset();
    fakeRedis.reset();
    headersGet.mockReset();
    warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.useFakeTimers();
    // 15:00 UTC -> الظهيرة category
    vi.setSystemTime(new Date("2026-03-01T15:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
    warnSpy.mockRestore();
  });

  it("captures clues from headers, history and caches them in Redis for 30 days", async () => {
    headersGet.mockImplementation((name: string) =>
      name === "user-agent"
        ? "Mozilla/5.0 (Windows NT 10.0) Chrome/120.0 Safari/537.36"
        : name === "cf-ipcountry"
          ? "EG"
          : null,
    );
    fakeDb.seed("Message", [
      makeMessage({ recipientId: "r1", senderFingerprint: "fp1" }),
      makeMessage({ recipientId: "r1", senderFingerprint: "fp1" }),
    ]);

    const clues = await captureAndSaveClues("m1", "r1", "fp1");

    expect(clues).toEqual({
      device: "كمبيوتر Windows 🖥️",
      browser: "Google Chrome",
      timeOfDay: getTimeOfDayCategory(15),
      country: "مصر 🇪🇬",
      isRecurring: true,
      messageCount: 2,
    });
    expect(fakeRedis.set).toHaveBeenCalledWith(
      "message:clues:m1",
      JSON.stringify(clues),
      "EX",
      60 * 60 * 24 * 30,
    );
  });

  it("treats a first-time sender as not recurring (count 0 normalised to 1)", async () => {
    headersGet.mockImplementation((name: string) =>
      name === "x-vercel-ip-country" ? "US" : name === "user-agent" ? "Firefox/121.0" : null,
    );

    const clues = await captureAndSaveClues("m2", "r1", "fp-new");
    expect(clues.isRecurring).toBe(false);
    expect(clues.messageCount).toBe(1);
    expect(clues.country).toBe("الولايات المتحدة 🇺🇸");
    expect(clues.browser).toBe("Mozilla Firefox");
  });

  it("prefers cf-ipcountry over x-vercel-ip-country and x-country-code", async () => {
    headersGet.mockImplementation((name: string) => {
      if (name === "cf-ipcountry") return "SA";
      if (name === "x-vercel-ip-country") return "AE";
      if (name === "x-country-code") return "KW";
      return null;
    });
    const clues = await captureAndSaveClues("m3", "r1", "fp");
    expect(clues.country).toBe("السعودية 🇸🇦");
  });

  it("falls back to x-country-code and then unknown country", async () => {
    headersGet.mockImplementation((name: string) =>
      name === "x-country-code" ? "JO" : null,
    );
    expect((await captureAndSaveClues("m4", "r1", "fp")).country).toBe("الأردن 🇯🇴");

    headersGet.mockImplementation(() => null);
    expect((await captureAndSaveClues("m5", "r1", "fp")).country).toBe("غير محدد 🌍");
  });

  it("uses 1 message count if the history query fails and still tolerates Redis failure", async () => {
    headersGet.mockImplementation(() => null);
    fakeDb.failNext("Message", "count", new Error("db down"));
    fakeRedis.failure = new Error("redis down");

    const clues = await captureAndSaveClues("m6", "r1", "fp");
    expect(clues.messageCount).toBe(1);
    expect(clues.isRecurring).toBe(false);
    expect(warnSpy).toHaveBeenCalledWith("[Clues] Could not save to Redis:", expect.any(Error));
  });

  it("returns cached clues from Redis when present", async () => {
    const cached = {
      device: "iPhone 📱",
      browser: "Apple Safari",
      timeOfDay: "x",
      country: "مصر 🇪🇬",
      isRecurring: true,
      messageCount: 4,
    };
    await fakeRedis.set("message:clues:m1", JSON.stringify(cached));

    expect(await getMessageClues("m1", "r1")).toEqual(cached);
  });

  it("falls back to deriving clues from fingerprint history when Redis misses", async () => {
    fakeDb.seed("Message", [
      makeMessage({ recipientId: "r1", senderFingerprint: "fp1" }),
      makeMessage({ recipientId: "r1", senderFingerprint: "fp1" }),
    ]);

    const clues = await getMessageClues("m-missing", "r1", "fp1");
    expect(clues).toEqual({
      device: "جهاز ذكي 📱",
      browser: "متصفح الويب",
      timeOfDay: "وقت الإرسال 🕒",
      country: "دولة عربية / دولية 🌍",
      isRecurring: true,
      messageCount: 2,
    });
  });

  it("falls back when Redis errors and returns null if DB also fails", async () => {
    fakeRedis.failure = new Error("redis down");
    fakeDb.failNext("Message", "count", new Error("db down"));

    expect(await getMessageClues("m1", "r1", "fp1")).toBeNull();
  });

  it("returns null when no Redis data and no fingerprint fallback is given", async () => {
    expect(await getMessageClues("m1", "r1")).toBeNull();
  });

  it("derives non-recurring clues for a single message when Redis misses", async () => {
    fakeDb.seed("Message", [makeMessage({ recipientId: "r1", senderFingerprint: "fp1" })]);
    const clues = await getMessageClues("m1", "r1", "fp1");
    expect(clues?.isRecurring).toBe(false);
    expect(clues?.messageCount).toBe(1);
  });
});
