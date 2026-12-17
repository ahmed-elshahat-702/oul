import { describe, expect, it, vi, beforeEach } from "vitest";
import { fakeDb } from "@/tests/helpers/fake-db";
import { makeMessage, makeReport, makeSession } from "@/tests/helpers/fixtures";

const { authMock, revalidatePathMock, processModerationJobMock } = vi.hoisted(() => ({
  authMock: vi.fn(),
  revalidatePathMock: vi.fn(),
  processModerationJobMock: vi.fn(),
}));

vi.mock("@/prisma/db", () => ({ db: fakeDb.db }));
vi.mock("@/auth", () => ({ auth: authMock }));
vi.mock("next/cache", () => ({ revalidatePath: revalidatePathMock }));
vi.mock("@/lib/moderation", () => ({
  processModerationJob: processModerationJobMock,
  classifyMessageToxicity: vi.fn(),
}));

import {
  approveFlaggedMessageAction,
  dismissReportAction,
  processModerationJob,
} from "@/actions/moderation";

describe("actions/moderation", () => {
  beforeEach(() => {
    fakeDb.reset();
    authMock.mockReset();
    revalidatePathMock.mockReset();
    processModerationJobMock.mockReset();
    authMock.mockResolvedValue(makeSession({ id: "u1" }));
    fakeDb.seed("Message", [makeMessage({ id: "m1", recipientId: "u1", status: "flagged" })]);
    fakeDb.seed("Report", [makeReport({ id: "rep1", messageId: "m1", status: "pending" })]);
  });

  it("re-exports processModerationJob from lib/moderation", () => {
    expect(processModerationJob).toBe(processModerationJobMock);
  });

  describe("dismissReportAction", () => {
    it("requires authentication", async () => {
      authMock.mockResolvedValue(null);
      expect(await dismissReportAction("rep1")).toEqual({ error: "unauthorized" });
    });

    it("returns notFound for unknown reports", async () => {
      expect(await dismissReportAction("missing")).toEqual({ error: "notFound" });
    });

    it("rejects reports for messages not owned by the current user", async () => {
      fakeDb.seed("Message", [makeMessage({ id: "m2", recipientId: "other" })]);
      fakeDb.seed("Report", [makeReport({ id: "rep2", messageId: "m2" })]);

      expect(await dismissReportAction("rep2")).toEqual({ error: "unauthorized" });
      expect(fakeDb.rows("Report").find((r) => r.id === "rep2")?.status).toBe("pending");
    });

    it("rejects reports whose message no longer exists", async () => {
      fakeDb.seed("Report", [makeReport({ id: "rep3", messageId: "gone" })]);
      expect(await dismissReportAction("rep3")).toEqual({ error: "unauthorized" });
    });

    it("marks the report reviewed, restores the message and revalidates", async () => {
      const result = await dismissReportAction("rep1");
      expect(result).toEqual({ success: true, message: "reportDismissed" });

      const report = fakeDb.rows("Report").find((r) => r.id === "rep1")!;
      expect(report.status).toBe("reviewed");
      expect(report.reviewedAt).toBeInstanceOf(Date);
      expect(fakeDb.rows("Message").find((m) => m.id === "m1")?.status).toBe("approved");
      expect(revalidatePathMock).toHaveBeenCalledWith("/inbox");
    });
  });

  describe("approveFlaggedMessageAction", () => {
    it("requires authentication", async () => {
      authMock.mockResolvedValue(null);
      expect(await approveFlaggedMessageAction("m1")).toEqual({ error: "unauthorized" });
    });

    it("rejects missing or unowned messages", async () => {
      expect(await approveFlaggedMessageAction("missing")).toEqual({ error: "unauthorized" });
      fakeDb.seed("Message", [makeMessage({ id: "m2", recipientId: "other" })]);
      expect(await approveFlaggedMessageAction("m2")).toEqual({ error: "unauthorized" });
    });

    it("approves the flagged message and revalidates", async () => {
      expect(await approveFlaggedMessageAction("m1")).toEqual({ success: true });
      expect(fakeDb.rows("Message").find((m) => m.id === "m1")?.status).toBe("approved");
      expect(revalidatePathMock).toHaveBeenCalledWith("/inbox");
    });
  });
});
