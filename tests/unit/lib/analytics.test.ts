import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { fakeDb } from "@/tests/helpers/fake-db";

const { fingerprintMock } = vi.hoisted(() => ({ fingerprintMock: vi.fn() }));

vi.mock("@/prisma/db", () => ({ db: fakeDb.db }));
vi.mock("@/lib/fingerprint", () => ({ getRequestFingerprint: fingerprintMock }));

import { recordProfileVisit } from "@/lib/analytics";

describe("lib/analytics", () => {
  beforeEach(() => {
    fakeDb.reset();
    fingerprintMock.mockReset();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-06-15T14:35:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("does nothing when no fingerprint is available", async () => {
    fingerprintMock.mockResolvedValue(null);
    await recordProfileVisit("u1");
    expect(fakeDb.rows("ProfileVisit")).toHaveLength(0);
  });

  it("records one visit with day and hour", async () => {
    fingerprintMock.mockResolvedValue("fp1");
    await recordProfileVisit("u1");

    expect(fakeDb.rows("ProfileVisit")).toHaveLength(1);
    expect(fakeDb.rows("ProfileVisit")[0]).toMatchObject({
      recipientId: "u1",
      visitorFingerprint: "fp1",
      visitedDay: "2026-06-15",
      visitedHour: 14,
    });
  });

  it("does not record a second visit on the same day", async () => {
    fingerprintMock.mockResolvedValue("fp1");
    await recordProfileVisit("u1");
    await recordProfileVisit("u1");

    expect(fakeDb.rows("ProfileVisit")).toHaveLength(1);
  });

  it("records again on a new day", async () => {
    fingerprintMock.mockResolvedValue("fp1");
    await recordProfileVisit("u1");

    vi.setSystemTime(new Date("2026-06-16T08:00:00.000Z"));
    await recordProfileVisit("u1");

    expect(fakeDb.rows("ProfileVisit")).toHaveLength(2);
  });
});
