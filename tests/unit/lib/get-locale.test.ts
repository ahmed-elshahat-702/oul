import { describe, expect, it, vi, beforeEach } from "vitest";

const cookieGet = vi.fn();
const headersGet = vi.fn();

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({ get: cookieGet })),
  headers: vi.fn(async () => ({ get: headersGet })),
}));

import { getLocale } from "@/lib/get-locale";

describe("lib/get-locale", () => {
  beforeEach(() => {
    cookieGet.mockReset();
    headersGet.mockReset();
  });

  it("uses a valid locale cookie", async () => {
    cookieGet.mockReturnValue({ value: "en" });
    expect(await getLocale()).toBe("en");
  });

  it("ignores unknown cookie values and falls back to Accept-Language", async () => {
    cookieGet.mockReturnValue({ value: "fr" });
    headersGet.mockReturnValue("fr-FR,fr;q=0.9,en-US;q=0.8");
    expect(await getLocale()).toBe("en");
  });

  it("picks Arabic from Accept-Language when present", async () => {
    cookieGet.mockReturnValue(undefined);
    headersGet.mockReturnValue("ar-EG,ar;q=0.9,en;q=0.8");
    expect(await getLocale()).toBe("ar");
  });

  it("returns default locale when no preference matches", async () => {
    cookieGet.mockReturnValue(undefined);
    headersGet.mockReturnValue("de-DE,de;q=0.9");
    expect(await getLocale()).toBe("ar");
  });

  it("returns default locale when Accept-Language is missing", async () => {
    cookieGet.mockReturnValue(undefined);
    headersGet.mockReturnValue(null);
    expect(await getLocale()).toBe("ar");
  });

  it("ignores header errors gracefully", async () => {
    cookieGet.mockReturnValue(undefined);
    headersGet.mockImplementation(() => {
      throw new Error("outside request scope");
    });
    expect(await getLocale()).toBe("ar");
  });
});
