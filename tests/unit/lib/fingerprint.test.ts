import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { createHmac } from "node:crypto";

const { headersGet } = vi.hoisted(() => ({ headersGet: vi.fn() }));
vi.mock("next/headers", () => ({
  headers: vi.fn(async () => ({ get: headersGet })),
}));

import { getRequestFingerprint } from "@/lib/fingerprint";

const secret = "test-fingerprint-secret";

function expected(day: string, ip: string, ua: string) {
  return createHmac("sha256", secret).update(`${day}\u0000${ip}\u0000${ua}`).digest("hex");
}

describe("lib/fingerprint", () => {
  beforeEach(() => {
    headersGet.mockReset();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-10T10:00:00.000Z"));
    vi.stubEnv("FINGERPRINT_SECRET", secret);
    vi.stubEnv("NODE_ENV", "test");
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it("derives a deterministic HMAC from day, first forwarded IP and user-agent", async () => {
    headersGet.mockImplementation((name: string) =>
      name === "x-forwarded-for"
        ? "203.0.113.5, 10.0.0.1"
        : name === "user-agent"
          ? "TestAgent/1.0"
          : null,
    );

    const first = await getRequestFingerprint();
    const second = await getRequestFingerprint();

    expect(first).toBe(expected("2026-05-10", "203.0.113.5", "TestAgent/1.0"));
    expect(second).toBe(first);
    expect(first).toMatch(/^[a-f0-9]{64}$/);
  });

  it("falls back to x-real-ip and then unknown", async () => {
    headersGet.mockImplementation((name: string) =>
      name === "x-real-ip" ? "198.51.100.7" : null,
    );
    expect(await getRequestFingerprint()).toBe(expected("2026-05-10", "198.51.100.7", "unknown"));

    headersGet.mockImplementation(() => null);
    expect(await getRequestFingerprint()).toBe(expected("2026-05-10", "unknown", "unknown"));
  });

  it("rotates daily", async () => {
    headersGet.mockImplementation((name: string) => (name === "user-agent" ? "UA" : null));
    const day1 = await getRequestFingerprint();

    vi.setSystemTime(new Date("2026-05-11T00:00:01.000Z"));
    const day2 = await getRequestFingerprint();

    expect(day1).toBe(expected("2026-05-10", "unknown", "UA"));
    expect(day2).toBe(expected("2026-05-11", "unknown", "UA"));
    expect(day1).not.toBe(day2);
  });

  it("uses the dev fallback salt outside production when no secret is set", async () => {
    vi.stubEnv("FINGERPRINT_SECRET", "");
    vi.stubEnv("NODE_ENV", "development");
    headersGet.mockImplementation(() => null);

    const fp = await getRequestFingerprint();
    const manual = createHmac("sha256", "dev-fallback-salt-oul")
      .update("2026-05-10\u0000unknown\u0000unknown")
      .digest("hex");
    expect(fp).toBe(manual);
  });

  it("returns null in production without a secret", async () => {
    vi.stubEnv("FINGERPRINT_SECRET", "");
    vi.stubEnv("NODE_ENV", "production");
    headersGet.mockImplementation(() => null);

    expect(await getRequestFingerprint()).toBeNull();
    expect(headersGet).not.toHaveBeenCalled();
  });
});
