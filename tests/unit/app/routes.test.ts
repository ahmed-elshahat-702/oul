import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { fakeDb } from "@/tests/helpers/fake-db";
import { dictionaries } from "@/tests/helpers/dictionaries";

const { getLocaleMock } = vi.hoisted(() => ({ getLocaleMock: vi.fn() }));
vi.mock("@/lib/get-locale", () => ({ getLocale: getLocaleMock }));

vi.mock("@/prisma/db", () => ({ db: fakeDb.db }));

import manifest from "@/app/manifest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";

describe("app routes metadata", () => {
  const originalAuthUrl = process.env.AUTH_URL;

  beforeEach(() => {
    fakeDb.reset();
    getLocaleMock.mockReset();
    delete process.env.AUTH_URL;
  });

  afterEach(() => {
    if (originalAuthUrl === undefined) delete process.env.AUTH_URL;
    else process.env.AUTH_URL = originalAuthUrl;
  });

  describe("manifest", () => {
    it("builds an Arabic RTL manifest by default", async () => {
      getLocaleMock.mockResolvedValue("ar");
      const result = await manifest();
      expect(result.lang).toBe("ar");
      expect(result.dir).toBe("rtl");
      expect(result.name).toBe(dictionaries.ar.manifest.name);
      expect(result.short_name).toBe(dictionaries.ar.manifest.shortName);
      expect(result.display).toBe("standalone");
      expect(result.start_url).toBe("/");
      expect(result.icons).toHaveLength(2);
      expect(result.shortcuts?.map((s) => s.url)).toEqual(["/inbox", "/settings"]);
    });

    it("builds an English LTR manifest when locale is en", async () => {
      getLocaleMock.mockResolvedValue("en");
      const result = await manifest();
      expect(result.lang).toBe("en");
      expect(result.dir).toBe("ltr");
      expect(result.name).toBe(dictionaries.en.manifest.name);
    });
  });

  describe("robots", () => {
    it("disallows private routes and points to sitemap", () => {
      const result = robots();
      expect(result.rules).toMatchObject({
        userAgent: "*",
        allow: "/",
        disallow: expect.arrayContaining(["/inbox", "/settings", "/analytics", "/api/", "/complete-profile"]),
      });
      expect(result.sitemap).toBe("https://oul.app/sitemap.xml");
    });

    it("uses AUTH_URL when configured", () => {
      process.env.AUTH_URL = "https://example.test";
      const result = robots();
      expect(result.sitemap).toBe("https://example.test/sitemap.xml");
    });
  });

  describe("sitemap", () => {
    it("includes static routes and dynamic profile routes", async () => {
      process.env.AUTH_URL = "https://example.test";
      fakeDb.seed("User", [
        { id: "u1", username: "alice", createdAt: new Date("2026-01-02T00:00:00Z") },
        { id: "u2", username: null },
      ]);

      const result = await sitemap();
      const urls = result.map((entry) => entry.url);
      expect(urls).toContain("https://example.test");
      expect(urls).toContain("https://example.test/login");
      expect(urls).toContain("https://example.test/register");
      expect(urls).toContain("https://example.test/alice");
      expect(urls).toHaveLength(4);
    });

    it("falls back to static routes when the DB query fails", async () => {
      fakeDb.failNext("User", "all", new Error("db down"));
      const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      const result = await sitemap();
      expect(result.map((entry) => entry.url)).toEqual([
        "https://oul.app",
        "https://oul.app/login",
        "https://oul.app/register",
      ]);
      expect(errorSpy).toHaveBeenCalled();
    });
  });
});
