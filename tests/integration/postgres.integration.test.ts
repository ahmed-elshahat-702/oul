import { describe, it, expect, vi, beforeAll, afterEach, afterAll } from "vitest";
import { spawnSync } from "node:child_process";
import { Temporal } from "@js-temporal/polyfill";

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (testDatabaseUrl) {
  process.env.DATABASE_URL = testDatabaseUrl;
}

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  revalidatePath: vi.fn(),
  getRequestFingerprint: vi.fn(),
  checkMessageRateLimit: vi.fn(),
  enqueueModerationJob: vi.fn(),
  processModerationJob: vi.fn(),
  captureAndSaveClues: vi.fn(),
  getMessageClues: vi.fn(),
  uploadPublicAsset: vi.fn(),
  deletePublicAsset: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/fingerprint", () => ({
  getRequestFingerprint: mocks.getRequestFingerprint,
}));
vi.mock("@/lib/rate-limit", () => ({
  checkMessageRateLimit: mocks.checkMessageRateLimit,
}));
vi.mock("@/lib/queue", () => ({
  enqueueModerationJob: mocks.enqueueModerationJob,
}));
vi.mock("@/lib/moderation", () => ({
  processModerationJob: mocks.processModerationJob,
}));
vi.mock("@/lib/clues", () => ({
  captureAndSaveClues: mocks.captureAndSaveClues,
  getMessageClues: mocks.getMessageClues,
}));
vi.mock("@/lib/s3-client", () => ({
  uploadPublicAsset: mocks.uploadPublicAsset,
  deletePublicAsset: mocks.deletePublicAsset,
}));

type Db = typeof import("@/prisma/db").db;
type SendMessage = typeof import("@/actions/messages").sendMessage;

let db: Db;
let sendMessage: SendMessage;

const describeDb = testDatabaseUrl ? describe : describe.skip;

let seq = 0;
const uniq = (prefix: string) => `${prefix}_${Date.now()}_${seq++}`;

const createdUserIds: string[] = [];
const createdMessageIds: string[] = [];
const createdReportIds: string[] = [];
const createdBlockedIds: string[] = [];
const createdFilterIds: string[] = [];
const createdVisitIds: string[] = [];

async function cleanup() {
  const safeDelete = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
    } catch {
      // Already deleted (for example by cascade) or table missing.
    }
  };

  for (const id of createdReportIds.splice(0)) {
    await safeDelete(() => db.orm.public.Report.where({ id }).delete());
  }
  for (const id of createdMessageIds.splice(0)) {
    await safeDelete(() => db.orm.public.Message.where({ id }).delete());
  }
  for (const id of createdVisitIds.splice(0)) {
    await safeDelete(() => db.orm.public.ProfileVisit.where({ id }).delete());
  }
  for (const id of createdBlockedIds.splice(0)) {
    await safeDelete(() => db.orm.public.BlockedFingerprint.where({ id }).delete());
  }
  for (const id of createdFilterIds.splice(0)) {
    await safeDelete(() => db.orm.public.WordFilter.where({ id }).delete());
  }
  for (const id of createdUserIds.splice(0)) {
    await safeDelete(() => db.orm.public.User.where({ id }).delete());
  }
}

describeDb("PostgreSQL integration", () => {
  beforeAll(async () => {
    const result = spawnSync(
      process.platform === "win32" ? "pnpm.cmd" : "pnpm",
      ["prisma", "db", "update", "--no-interactive"],
      {
        env: { ...process.env, DATABASE_URL: testDatabaseUrl },
        encoding: "utf8",
        shell: process.platform === "win32",
      },
    );

    if (result.status !== 0) {
      throw new Error(
        `Failed to apply Prisma contract to TEST_DATABASE_URL.\n${result.stdout ?? ""}\n${result.stderr ?? ""}`,
      );
    }

    vi.resetModules();
    ({ db } = await import("@/prisma/db"));
    ({ sendMessage } = await import("@/actions/messages"));
  }, 120_000);

  afterEach(async () => {
    await cleanup();
    Object.values(mocks).forEach((mock) => mock.mockReset());
  });

  afterAll(async () => {
    await cleanup();
    // Close pooled connections so the Vitest worker can exit cleanly.
    const closeable = db as unknown as { close?: () => Promise<void>; $disconnect?: () => Promise<void> };
    if (typeof closeable.close === "function") {
      await closeable.close();
    } else if (typeof closeable.$disconnect === "function") {
      await closeable.$disconnect();
    }
  });

  it("enforces unique constraints, foreign keys and cascading deletes", async () => {
    const email1 = `${uniq("u1")}@test.dev`;
    const username1 = uniq("user1");
    const u1 = await db.orm.public.User.create({ email: email1, username: username1 });
    createdUserIds.push(u1.id);
    const u2 = await db.orm.public.User.create({
      email: `${uniq("u2")}@test.dev`,
      username: uniq("user2"),
    });
    createdUserIds.push(u2.id);

    // Unique username and email.
    await expect(
      db.orm.public.User.create({
        email: `${uniq("u3")}@test.dev`,
        username: username1,
      }),
    ).rejects.toThrow();
    await expect(
      db.orm.public.User.create({
        email: email1,
        username: uniq("user4"),
      }),
    ).rejects.toThrow();

    // Message defaults + foreign key to recipient.
    const m1 = await db.orm.public.Message.create({
      recipientId: u1.id,
      senderId: u2.id,
      content: "first message",
      senderFingerprint: uniq("fp"),
      status: "pending",
    });
    createdMessageIds.push(m1.id);
    expect(m1.status).toBe("pending");
    expect(m1.senderDeleted).toBe(false);
    expect(m1.recipientDeleted).toBe(false);
    expect(m1.isReplyPublic).toBe(false);

    await expect(
      db.orm.public.Message.create({
        recipientId: "00000000-0000-0000-0000-000000000000",
        content: "orphan",
        senderFingerprint: uniq("fp"),
      }),
    ).rejects.toThrow();

    // Unique blocked fingerprint per user.
    const blocked = await db.orm.public.BlockedFingerprint.create({
      userId: u1.id,
      fingerprint: "blocked-fp",
    });
    createdBlockedIds.push(blocked.id);
    await expect(
      db.orm.public.BlockedFingerprint.create({
        userId: u1.id,
        fingerprint: "blocked-fp",
      }),
    ).rejects.toThrow();

    // Unique profile visit per recipient + visitor + day.
    const visit = await db.orm.public.ProfileVisit.create({
      recipientId: u1.id,
      visitorFingerprint: "visitor-fp",
      visitedDay: "2025-01-01",
      visitedHour: 10,
    });
    createdVisitIds.push(visit.id);
    await expect(
      db.orm.public.ProfileVisit.create({
        recipientId: u1.id,
        visitorFingerprint: "visitor-fp",
        visitedDay: "2025-01-01",
        visitedHour: 11,
      }),
    ).rejects.toThrow();

    const report = await db.orm.public.Report.create({
      messageId: m1.id,
      reason: "spam",
    });
    createdReportIds.push(report.id);
    expect(report.status).toBe("pending");

    // Message sent by u1 (received by u2) must survive with senderId set to null.
    const m2 = await db.orm.public.Message.create({
      recipientId: u2.id,
      senderId: u1.id,
      content: "sent by u1",
      senderFingerprint: uniq("fp"),
    });
    createdMessageIds.push(m2.id);

    const filter = await db.orm.public.WordFilter.create({
      userId: u1.id,
      word: "spam",
    });
    createdFilterIds.push(filter.id);

    await db.orm.public.User.where({ id: u1.id }).delete();

    expect(await db.orm.public.Message.where({ id: m1.id }).first()).toBeNull();
    expect(await db.orm.public.Report.where({ id: report.id }).first()).toBeNull();
    expect(await db.orm.public.BlockedFingerprint.where({ id: blocked.id }).first()).toBeNull();
    expect(await db.orm.public.ProfileVisit.where({ id: visit.id }).first()).toBeNull();
    expect(await db.orm.public.WordFilter.where({ id: filter.id }).first()).toBeNull();

    const surviving = await db.orm.public.Message.where({ id: m2.id }).first();
    expect(surviving).not.toBeNull();
    expect(surviving?.senderId).toBeNull();
  });

  it("orders, filters, limits and counts messages by recipient", async () => {
    const user = await db.orm.public.User.create({
      email: `${uniq("order")}@test.dev`,
      username: uniq("order"),
    });
    createdUserIds.push(user.id);

    const dates = [
      new Date("2025-01-01T00:00:00.000Z"),
      new Date("2025-01-02T00:00:00.000Z"),
      new Date("2025-01-03T00:00:00.000Z"),
    ];
    const contents = ["oldest", "middle", "newest"];
    const statuses = ["pending", "approved", "pending"] as const;

    for (let i = 0; i < 3; i++) {
      const message = await db.orm.public.Message.create({
        recipientId: user.id,
        content: contents[i],
        senderFingerprint: uniq("fp"),
        status: statuses[i],
        createdAt: Temporal.Instant.from(dates[i].toISOString()) as never,
      });
      createdMessageIds.push(message.id);
    }

    const desc = await db.orm.public.Message.where({ recipientId: user.id })
      .orderBy((m) => m.createdAt.desc())
      .all();
    expect(desc.map((m) => m.content)).toEqual(["newest", "middle", "oldest"]);

    const ascLimited = await db.orm.public.Message.where({ recipientId: user.id })
      .orderBy((m) => m.createdAt.asc())
      .limit(2)
      .all();
    expect(ascLimited.map((m) => m.content)).toEqual(["oldest", "middle"]);

    const pending = await db.orm.public.Message.where({
      recipientId: user.id,
      status: "pending",
    }).all();
    expect(pending.map((m) => m.content).sort()).toEqual(["newest", "oldest"]);

    const count = await db.orm.public.Message.where({ recipientId: user.id }).count();
    expect(count).toBe(3);
  });

  it("sendMessage persists a pending message, stores prompt content and honours guards", async () => {
    const recipient = await db.orm.public.User.create({
      email: `${uniq("recipient")}@test.dev`,
      username: uniq("recipient"),
      privacySettings: { acceptMessages: true },
    });
    createdUserIds.push(recipient.id);

    mocks.auth.mockResolvedValue(null);
    mocks.getRequestFingerprint.mockResolvedValue("fp-integration");
    mocks.checkMessageRateLimit.mockResolvedValue({ allowed: true });
    mocks.processModerationJob.mockResolvedValue(undefined);
    mocks.enqueueModerationJob.mockResolvedValue(undefined);
    mocks.captureAndSaveClues.mockResolvedValue(undefined);

    const form = new FormData();
    form.set("recipientUsername", recipient.username ?? "");
    form.set("content", "  Hello from integration  ");
    form.set("customPrompt", " What do you think? ");

    const state = await sendMessage(null, form);
    expect(state).toEqual({ success: true });
    expect(mocks.getRequestFingerprint).toHaveBeenCalled();
    expect(mocks.checkMessageRateLimit).toHaveBeenCalledWith(
      "fp-integration",
      recipient.username,
    );

    const rows = await db.orm.public.Message.where({ recipientId: recipient.id }).all();
    rows.forEach((row) => createdMessageIds.push(row.id));
    expect(rows).toHaveLength(1);
    expect(rows[0].content).toBe(
      "[سؤال: What do you think?]\n\nHello from integration",
    );
    expect(rows[0].status).toBe("pending");
    expect(rows[0].senderFingerprint).toBe("fp-integration");
    expect(rows[0].senderId).toBeNull();
    expect(mocks.processModerationJob).toHaveBeenCalledWith(rows[0].id, recipient.id);
    expect(mocks.enqueueModerationJob).toHaveBeenCalledWith(rows[0].id, recipient.id);
    expect(mocks.captureAndSaveClues).toHaveBeenCalledWith(
      rows[0].id,
      recipient.id,
      "fp-integration",
    );

    // Plain message trims content and has no prompt wrapper.
    const plainForm = new FormData();
    plainForm.set("recipientUsername", recipient.username ?? "");
    plainForm.set("content", "  Plain message  ");
    mocks.getRequestFingerprint.mockResolvedValueOnce("fp-plain");
    const plainState = await sendMessage(null, plainForm);
    expect(plainState).toEqual({ success: true });
    const allRows = await db.orm.public.Message.where({ recipientId: recipient.id }).all();
    const plainRow = allRows.find((row) => row.senderFingerprint === "fp-plain");
    expect(plainRow).toBeTruthy();
    if (plainRow) createdMessageIds.push(plainRow.id);
    expect(plainRow?.content).toBe("Plain message");

    // Blocked sender fingerprint.
    const blocked = await db.orm.public.BlockedFingerprint.create({
      userId: recipient.id,
      fingerprint: "fp-blocked",
    });
    createdBlockedIds.push(blocked.id);
    mocks.getRequestFingerprint.mockResolvedValueOnce("fp-blocked");
    const blockedForm = new FormData();
    blockedForm.set("recipientUsername", recipient.username ?? "");
    blockedForm.set("content", "blocked");
    expect(await sendMessage(null, blockedForm)).toEqual({ error: "senderBlocked" });

    // Word filter.
    const filter = await db.orm.public.WordFilter.create({
      userId: recipient.id,
      word: "forbidden",
    });
    createdFilterIds.push(filter.id);
    mocks.getRequestFingerprint.mockResolvedValueOnce("fp-word");
    const filteredForm = new FormData();
    filteredForm.set("recipientUsername", recipient.username ?? "");
    filteredForm.set("content", "This is FORBIDDEN content");
    expect(await sendMessage(null, filteredForm)).toEqual({ error: "messageFiltered" });

    const finalRows = await db.orm.public.Message.where({ recipientId: recipient.id }).all();
    finalRows.forEach((row) => createdMessageIds.push(row.id));
    expect(finalRows).toHaveLength(2);
  });
});
