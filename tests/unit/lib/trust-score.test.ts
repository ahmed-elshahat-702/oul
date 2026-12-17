import { describe, expect, it, beforeEach } from "vitest";
import { fakeDb } from "@/tests/helpers/fake-db";
import { makeMessage } from "@/tests/helpers/fixtures";

vi.mock("@/prisma/db", () => ({ db: fakeDb.db }));

import { getSenderTrustScore } from "@/lib/trust-score";

const seedStatuses = (statuses: string[]) => {
  fakeDb.seed(
    "Message",
    statuses.map((status) => makeMessage({ recipientId: "r1", senderFingerprint: "fp1", status })),
  );
};

describe("lib/trust-score", () => {
  beforeEach(() => fakeDb.reset());

  it("returns neutral 50 with no history", async () => {
    expect(await getSenderTrustScore("r1", "fp1")).toBe(50);
  });

  it("adds 10 per approved, read or starred message", async () => {
    seedStatuses(["approved", "read", "starred"]);
    expect(await getSenderTrustScore("r1", "fp1")).toBe(80);
  });

  it("subtracts 35 per flagged message", async () => {
    seedStatuses(["flagged"]);
    expect(await getSenderTrustScore("r1", "fp1")).toBe(15);

    seedStatuses(["flagged"]);
    expect(await getSenderTrustScore("r1", "fp1")).toBe(0);
  });

  it("ignores pending messages", async () => {
    seedStatuses(["pending", "pending"]);
    expect(await getSenderTrustScore("r1", "fp1")).toBe(50);
  });

  it("clamps to the 0–100 range", async () => {
    seedStatuses(Array.from({ length: 8 }, () => "approved"));
    expect(await getSenderTrustScore("r1", "fp1")).toBe(100);

    seedStatuses(["flagged", "flagged", "flagged", "flagged"]);
    expect(await getSenderTrustScore("r1", "fp1")).toBe(0);
  });

  it("only considers the requested recipient and fingerprint", async () => {
    fakeDb.seed("Message", [
      makeMessage({ recipientId: "r1", senderFingerprint: "fp1", status: "flagged" }),
      makeMessage({ recipientId: "r2", senderFingerprint: "fp1", status: "approved" }),
      makeMessage({ recipientId: "r1", senderFingerprint: "fp2", status: "approved" }),
    ]);
    expect(await getSenderTrustScore("r1", "fp1")).toBe(15);
  });
});
