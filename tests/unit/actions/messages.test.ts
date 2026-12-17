import { describe, expect, it, vi, beforeEach } from "vitest";
import { fakeDb } from "@/tests/helpers/fake-db";
import {
  FILE_BYTES,
  makeFile,
  makeFormData,
  makeMessage,
  makeSession,
  makeUser,
} from "@/tests/helpers/fixtures";

const m = vi.hoisted(() => ({
  auth: vi.fn(),
  revalidatePath: vi.fn(),
  getRequestFingerprint: vi.fn(),
  checkMessageRateLimit: vi.fn(),
  uploadPublicAsset: vi.fn(),
  deletePublicAsset: vi.fn(),
  enqueueModerationJob: vi.fn(),
  processModerationJob: vi.fn(),
  captureAndSaveClues: vi.fn(),
  getMessageClues: vi.fn(),
}));

vi.mock("@/prisma/db", () => ({ db: fakeDb.db }));
vi.mock("@/auth", () => ({ auth: m.auth }));
vi.mock("next/cache", () => ({ revalidatePath: m.revalidatePath }));
vi.mock("@/lib/fingerprint", () => ({ getRequestFingerprint: m.getRequestFingerprint }));
vi.mock("@/lib/rate-limit", () => ({ checkMessageRateLimit: m.checkMessageRateLimit }));
vi.mock("@/lib/s3-client", () => ({
  uploadPublicAsset: m.uploadPublicAsset,
  deletePublicAsset: m.deletePublicAsset,
}));
vi.mock("@/lib/queue", () => ({ enqueueModerationJob: m.enqueueModerationJob }));
vi.mock("@/lib/moderation", () => ({ processModerationJob: m.processModerationJob }));
vi.mock("@/lib/clues", () => ({
  captureAndSaveClues: m.captureAndSaveClues,
  getMessageClues: m.getMessageClues,
}));

import {
  blockSender,
  deleteMessage,
  deleteReply,
  deleteSentForEveryone,
  deleteSentForMe,
  fetchMessageCluesAction,
  fetchSentMessagesAction,
  replyToMessage,
  reportMessage,
  sendMessage,
  toggleMessagePublic,
  toggleStarMessage,
  uploadReplyMedia,
} from "@/actions/messages";

function resetMocks() {
  for (const fn of Object.values(m)) fn.mockReset();
  m.getRequestFingerprint.mockResolvedValue("fp-1");
  m.checkMessageRateLimit.mockResolvedValue({ allowed: true });
  m.auth.mockResolvedValue(null);
  m.processModerationJob.mockResolvedValue(true);
  m.enqueueModerationJob.mockResolvedValue(true);
  m.captureAndSaveClues.mockResolvedValue({});
  m.uploadPublicAsset.mockResolvedValue("https://cdn.test/file.png");
  m.deletePublicAsset.mockResolvedValue(true);
}

const sendFd = (overrides: Record<string, string> = {}) =>
  makeFormData({
    recipientUsername: "bob",
    content: "hello there",
    ...overrides,
  });

describe("actions/messages", () => {
  let warnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    fakeDb.reset();
    resetMocks();
    vi.stubEnv("BLOCKED_KEYWORDS", "");
    warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  // ── sendMessage ─────────────────────────────────────────────────────

  describe("sendMessage", () => {
    beforeEach(() => {
      fakeDb.seed("User", [makeUser({ id: "r1", username: "bob", email: "bob@example.com" })]);
    });

    it("returns protectionUnavailable when fingerprint or recipient is missing", async () => {
      m.getRequestFingerprint.mockResolvedValue(null);
      expect(await sendMessage(null, sendFd())).toEqual({ error: "protectionUnavailable" });

      m.getRequestFingerprint.mockResolvedValue("fp-1");
      expect(await sendMessage(null, sendFd({ recipientUsername: "" }))).toEqual({
        error: "protectionUnavailable",
      });
      expect(warnSpy).toHaveBeenCalled();
    });

    it("maps rate limit results to rateLimited / protectionUnavailable", async () => {
      m.checkMessageRateLimit.mockResolvedValue({ allowed: false, reason: "limited" });
      expect(await sendMessage(null, sendFd())).toEqual({ error: "rateLimited" });

      m.checkMessageRateLimit.mockResolvedValue({ allowed: false, reason: "unavailable" });
      expect(await sendMessage(null, sendFd())).toEqual({ error: "protectionUnavailable" });

      expect(m.checkMessageRateLimit).toHaveBeenCalledWith("fp-1", "bob");
    });

    it("validates empty, whitespace-only and overlong content", async () => {
      expect(await sendMessage(null, sendFd({ content: "" }))).toEqual({ error: "messageEmpty" });
      expect(await sendMessage(null, sendFd({ content: "   " }))).toEqual({
        error: "messageEmpty",
      });
      expect(await sendMessage(null, sendFd({ content: "a".repeat(1001) }))).toEqual({
        error: "messageTooLong",
      });
      expect(await sendMessage(null, sendFd({ content: "a".repeat(1000) }))).toEqual({
        success: true,
      });
    });

    it("returns userNotFound for unknown recipients", async () => {
      expect(await sendMessage(null, sendFd({ recipientUsername: "ghost" }))).toEqual({
        error: "userNotFound",
      });
    });

    it("prevents authenticated users from messaging themselves by id", async () => {
      m.auth.mockResolvedValue(makeSession({ id: "r1", username: "bob" }));
      expect(await sendMessage(null, sendFd())).toEqual({ error: "cannotMessageSelf" });
    });

    it("prevents self-messaging by case-insensitive username even with a different id", async () => {
      m.auth.mockResolvedValue(makeSession({ id: "other-id", username: "BOB" }));
      expect(await sendMessage(null, sendFd())).toEqual({ error: "cannotMessageSelf" });
    });

    it("blocks senders whose fingerprint is blocked", async () => {
      fakeDb.seed("BlockedFingerprint", [{ id: "b1", userId: "r1", fingerprint: "fp-1" }]);
      expect(await sendMessage(null, sendFd())).toEqual({ error: "senderBlocked" });
    });

    it("respects privacy settings (disabled or followers-only)", async () => {
      fakeDb.reset();
      fakeDb.seed("User", [
        makeUser({ id: "r1", username: "bob", privacySettings: { acceptMessages: false } }),
      ]);
      expect(await sendMessage(null, sendFd())).toEqual({ error: "notAcceptingMessages" });

      fakeDb.reset();
      fakeDb.seed("User", [
        makeUser({ id: "r1", username: "bob", privacySettings: { messagePrivacy: "followers" } }),
      ]);
      expect(await sendMessage(null, sendFd())).toEqual({ error: "notAcceptingMessages" });
    });

    it("filters messages containing recipient word filters", async () => {
      fakeDb.seed("WordFilter", [{ id: "w1", userId: "r1", word: "spoiler" }]);
      expect(await sendMessage(null, sendFd({ content: "Big SPOILER here" }))).toEqual({
        error: "messageFiltered",
      });
      expect(fakeDb.rows("Message")).toHaveLength(0);
    });

    it("creates a pending message, captures clues, moderates and enqueues", async () => {
      const result = await sendMessage(null, sendFd({ content: "  hello there  " }));
      expect(result).toEqual({ success: true });

      expect(fakeDb.rows("Message")).toHaveLength(1);
      const created = fakeDb.rows("Message")[0];
      expect(created).toMatchObject({
        recipientId: "r1",
        content: "hello there",
        senderFingerprint: "fp-1",
        status: "pending",
        senderId: null,
      });
      expect(m.captureAndSaveClues).toHaveBeenCalledWith(created.id, "r1", "fp-1");
      expect(m.processModerationJob).toHaveBeenCalledWith(created.id, "r1");
      expect(m.enqueueModerationJob).toHaveBeenCalledWith(created.id, "r1");
      expect(m.auth).toHaveBeenCalled();
    });

    it("prefixes the active custom prompt to the message content", async () => {
      await sendMessage(null, sendFd({ content: " my answer ", customPrompt: "  Ask me?  " }));
      expect(fakeDb.rows("Message")[0].content).toBe("[سؤال: Ask me?]\n\nmy answer");
    });

    it("ignores a blank custom prompt", async () => {
      await sendMessage(null, sendFd({ content: "hi", customPrompt: "   " }));
      expect(fakeDb.rows("Message")[0].content).toBe("hi");
    });

    it("stores the authenticated sender id when messaging someone else", async () => {
      m.auth.mockResolvedValue(makeSession({ id: "s1", username: "sender" }));
      await sendMessage(null, sendFd());
      expect(fakeDb.rows("Message")[0].senderId).toBe("s1");
    });

    it("treats auth() failures as an anonymous sender", async () => {
      m.auth.mockRejectedValue(new Error("auth down"));
      expect(await sendMessage(null, sendFd())).toEqual({ success: true });
      expect(fakeDb.rows("Message")[0].senderId).toBeNull();
    });

    it("still succeeds if clue capture fails asynchronously", async () => {
      m.captureAndSaveClues.mockRejectedValue(new Error("redis down"));
      expect(await sendMessage(null, sendFd())).toEqual({ success: true });
    });
  });

  // ── replyToMessage ──────────────────────────────────────────────────

  describe("replyToMessage", () => {
    beforeEach(() => {
      fakeDb.seed("User", [makeUser({ id: "u1", username: "alice" })]);
      fakeDb.seed("Message", [makeMessage({ id: "m1", recipientId: "u1" })]);
      m.auth.mockResolvedValue(makeSession({ id: "u1" }));
    });

    it("requires authentication", async () => {
      m.auth.mockResolvedValue(null);
      expect(await replyToMessage("m1", "hi", false)).toEqual({ error: "unauthorized" });
    });

    it("rejects missing or unowned messages", async () => {
      expect(await replyToMessage("missing", "hi", false)).toEqual({ error: "unauthorized" });
      fakeDb.seed("Message", [makeMessage({ id: "m-other", recipientId: "u2" })]);
      expect(await replyToMessage("m-other", "hi", false)).toEqual({ error: "unauthorized" });
    });

    it("rejects replies longer than 1000 characters", async () => {
      expect(await replyToMessage("m1", "a".repeat(1001), false)).toEqual({
        error: "messageTooLong",
      });
    });

    it("saves trimmed reply content, visibility and revalidates paths", async () => {
      const result = await replyToMessage("m1", "  thanks!  ", true);
      expect(result).toEqual({ success: true });
      expect(fakeDb.rows("Message")[0]).toMatchObject({
        replyContent: "thanks!",
        isReplyPublic: true,
      });
      expect(m.revalidatePath).toHaveBeenCalledWith("/alice");
      expect(m.revalidatePath).toHaveBeenCalledWith("/inbox");
    });

    it("stores null for blank replies", async () => {
      await replyToMessage("m1", "   ", false);
      expect(fakeDb.rows("Message")[0]).toMatchObject({
        replyContent: null,
        isReplyPublic: false,
      });
    });

    it("skips the username revalidation when the user has no username", async () => {
      fakeDb.reset();
      fakeDb.seed("Message", [makeMessage({ id: "m1", recipientId: "u1" })]);
      m.auth.mockResolvedValue(makeSession({ id: "u1", username: null }));
      await replyToMessage("m1", "hi", false);
      expect(m.revalidatePath).toHaveBeenCalledTimes(1);
      expect(m.revalidatePath).toHaveBeenCalledWith("/inbox");
    });
  });

  // ── deleteReply ─────────────────────────────────────────────────────

  describe("deleteReply", () => {
    beforeEach(() => {
      fakeDb.seed("User", [
        makeUser({ id: "u1", username: "alice", privacySettings: { pinnedMessageId: "m1", theme: "midnight" } }),
      ]);
      fakeDb.seed("Message", [
        makeMessage({
          id: "m1",
          recipientId: "u1",
          replyContent: "reply",
          isReplyPublic: true,
          replyMediaUrl: "https://cdn.test/r.png",
          replyMediaType: "image/png",
        }),
      ]);
      m.auth.mockResolvedValue(makeSession({ id: "u1" }));
    });

    it("requires auth and ownership", async () => {
      m.auth.mockResolvedValue(null);
      expect(await deleteReply("m1")).toEqual({ error: "unauthorized" });

      m.auth.mockResolvedValue(makeSession({ id: "u2" }));
      expect(await deleteReply("m1")).toEqual({ error: "unauthorized" });
    });

    it("clears reply fields, deletes stored media, clears pin and revalidates", async () => {
      expect(await deleteReply("m1")).toEqual({ success: true });

      expect(m.deletePublicAsset).toHaveBeenCalledWith("https://cdn.test/r.png");
      expect(fakeDb.rows("Message")[0]).toMatchObject({
        replyContent: null,
        isReplyPublic: false,
        replyMediaUrl: null,
        replyMediaType: null,
      });
      expect(fakeDb.rows("User")[0].privacySettings).toEqual({
        pinnedMessageId: null,
        theme: "midnight",
      });
      expect(m.revalidatePath).toHaveBeenCalledWith("/alice");
      expect(m.revalidatePath).toHaveBeenCalledWith("/inbox");
    });

    it("does not call storage delete when there is no reply media", async () => {
      fakeDb.rows("Message")[0].replyMediaUrl = null;
      await deleteReply("m1");
      expect(m.deletePublicAsset).not.toHaveBeenCalled();
    });

    it("keeps the pin when a different message is pinned", async () => {
      fakeDb.rows("User")[0].privacySettings = { pinnedMessageId: "other", theme: "midnight" };
      await deleteReply("m1");
      expect(fakeDb.rows("User")[0].privacySettings.pinnedMessageId).toBe("other");
    });

    it("still succeeds when storage cleanup throws", async () => {
      m.deletePublicAsset.mockRejectedValue(new Error("storage down"));
      expect(await deleteReply("m1")).toEqual({ success: true });
    });
  });

  // ── toggleMessagePublic ─────────────────────────────────────────────

  describe("toggleMessagePublic", () => {
    beforeEach(() => {
      fakeDb.seed("User", [makeUser({ id: "u1", username: "alice" })]);
      fakeDb.seed("Message", [makeMessage({ id: "m1", recipientId: "u1", isReplyPublic: false })]);
      m.auth.mockResolvedValue(makeSession({ id: "u1" }));
    });

    it("enforces auth and ownership", async () => {
      m.auth.mockResolvedValue(null);
      expect(await toggleMessagePublic("m1")).toEqual({ error: "unauthorized" });
      m.auth.mockResolvedValue(makeSession({ id: "u2" }));
      expect(await toggleMessagePublic("m1")).toEqual({ error: "unauthorized" });
    });

    it("toggles public visibility on and off", async () => {
      expect(await toggleMessagePublic("m1")).toEqual({ success: true, isPublic: true });
      expect(fakeDb.rows("Message")[0].isReplyPublic).toBe(true);

      expect(await toggleMessagePublic("m1")).toEqual({ success: true, isPublic: false });
      expect(fakeDb.rows("Message")[0].isReplyPublic).toBe(false);
      expect(m.revalidatePath).toHaveBeenCalledWith("/alice");
      expect(m.revalidatePath).toHaveBeenCalledWith("/inbox");
    });
  });

  // ── toggleStarMessage ───────────────────────────────────────────────

  describe("toggleStarMessage", () => {
    beforeEach(() => {
      fakeDb.seed("Message", [makeMessage({ id: "m1", recipientId: "u1", status: "approved" })]);
      m.auth.mockResolvedValue(makeSession({ id: "u1" }));
    });

    it("enforces auth and ownership", async () => {
      m.auth.mockResolvedValue(null);
      expect(await toggleStarMessage("m1")).toEqual({ error: "unauthorized" });
      m.auth.mockResolvedValue(makeSession({ id: "u2" }));
      expect(await toggleStarMessage("m1")).toEqual({ error: "unauthorized" });
    });

    it("stars approved/other messages and unstars starred ones back to approved", async () => {
      expect(await toggleStarMessage("m1")).toEqual({ success: true });
      expect(fakeDb.rows("Message")[0].status).toBe("starred");

      expect(await toggleStarMessage("m1")).toEqual({ success: true });
      expect(fakeDb.rows("Message")[0].status).toBe("approved");
      expect(m.revalidatePath).toHaveBeenCalledWith("/inbox");
    });

    it("stars flagged messages", async () => {
      fakeDb.rows("Message")[0].status = "flagged";
      await toggleStarMessage("m1");
      expect(fakeDb.rows("Message")[0].status).toBe("starred");
    });
  });

  // ── reportMessage ───────────────────────────────────────────────────

  describe("reportMessage", () => {
    beforeEach(() => {
      fakeDb.seed("Message", [makeMessage({ id: "m1", recipientId: "u1", status: "approved" })]);
      m.auth.mockResolvedValue(makeSession({ id: "u1" }));
    });

    it("enforces auth and ownership", async () => {
      m.auth.mockResolvedValue(null);
      expect(await reportMessage("m1", "abuse")).toEqual({ error: "unauthorized" });
      m.auth.mockResolvedValue(makeSession({ id: "u2" }));
      expect(await reportMessage("m1", "abuse")).toEqual({ error: "unauthorized" });
    });

    it("creates a pending report and flags the message", async () => {
      expect(await reportMessage("m1", "  harassment  ")).toEqual({ success: true });
      expect(fakeDb.rows("Report")[0]).toMatchObject({
        messageId: "m1",
        reason: "harassment",
        status: "pending",
      });
      expect(fakeDb.rows("Message")[0].status).toBe("flagged");
      expect(m.revalidatePath).toHaveBeenCalledWith("/inbox");
    });

    it("defaults blank reasons to inappropriate", async () => {
      await reportMessage("m1", "   ");
      expect(fakeDb.rows("Report")[0].reason).toBe("inappropriate");
    });
  });

  // ── uploadReplyMedia ────────────────────────────────────────────────

  describe("uploadReplyMedia", () => {
    const mediaFd = (file: File | null) => {
      const fd = new FormData();
      if (file) fd.set("media", file);
      return fd;
    };

    beforeEach(() => {
      fakeDb.seed("Message", [makeMessage({ id: "m1", recipientId: "u1" })]);
      m.auth.mockResolvedValue(makeSession({ id: "u1" }));
    });

    it("enforces auth and ownership", async () => {
      m.auth.mockResolvedValue(null);
      expect(await uploadReplyMedia("m1", mediaFd(null))).toEqual({ error: "unauthorized" });
      m.auth.mockResolvedValue(makeSession({ id: "u2" }));
      expect(await uploadReplyMedia("m1", mediaFd(null))).toEqual({ error: "unauthorized" });
    });

    it("maps validation errors", async () => {
      expect(await uploadReplyMedia("m1", mediaFd(null))).toEqual({ error: "noFileUploaded" });

      const wrongType = makeFile(FILE_BYTES.png, "application/pdf", "a.pdf");
      expect(await uploadReplyMedia("m1", mediaFd(wrongType))).toEqual({
        error: "invalidMedia",
      });

      const huge = makeFile(new Uint8Array(15 * 1024 * 1024 + 1), "image/png", "a.png");
      expect(await uploadReplyMedia("m1", mediaFd(huge))).toEqual({ error: "fileTooLarge" });
    });

    it("returns storageUnavailable when upload fails", async () => {
      m.uploadPublicAsset.mockRejectedValue(new Error("s3 down"));
      const file = makeFile(FILE_BYTES.png, "image/png", "a.png");
      expect(await uploadReplyMedia("m1", mediaFd(file))).toEqual({
        error: "storageUnavailable",
      });
    });

    it("uploads media, stores URL/type and revalidates", async () => {
      const file = makeFile(FILE_BYTES.png, "image/png", "a.png");
      const result = await uploadReplyMedia("m1", mediaFd(file));

      expect(result).toEqual({
        success: true,
        data: { mediaUrl: "https://cdn.test/file.png", mediaType: "image/png" },
      });
      expect(m.uploadPublicAsset).toHaveBeenCalledWith(
        expect.objectContaining({
          key: expect.stringMatching(/^replies\/u1\/m1\/[^/]+\.png$/),
          contentType: "image/png",
        }),
      );
      expect(fakeDb.rows("Message")[0]).toMatchObject({
        replyMediaUrl: "https://cdn.test/file.png",
        replyMediaType: "image/png",
      });
      expect(m.revalidatePath).toHaveBeenCalledWith("/inbox");
    });

    it("deletes the previous media after replacing it", async () => {
      fakeDb.rows("Message")[0].replyMediaUrl = "https://cdn.test/old.png";
      const file = makeFile(FILE_BYTES.png, "image/png", "a.png");
      await uploadReplyMedia("m1", mediaFd(file));
      expect(m.deletePublicAsset).toHaveBeenCalledWith("https://cdn.test/old.png");
    });

    it("rolls back the upload when the DB update fails", async () => {
      fakeDb.failNext("Message", "update", new Error("db write failed"));
      const file = makeFile(FILE_BYTES.png, "image/png", "a.png");
      await expect(uploadReplyMedia("m1", mediaFd(file))).rejects.toThrow("db write failed");
      expect(m.deletePublicAsset).toHaveBeenCalledWith("https://cdn.test/file.png");
    });
  });

  // ── blockSender ─────────────────────────────────────────────────────

  describe("blockSender", () => {
    beforeEach(() => {
      fakeDb.seed("Message", [
        makeMessage({ id: "m1", recipientId: "u1", senderFingerprint: "fp-x" }),
      ]);
      m.auth.mockResolvedValue(makeSession({ id: "u1" }));
    });

    it("enforces auth and ownership", async () => {
      m.auth.mockResolvedValue(null);
      expect(await blockSender("m1")).toEqual({ error: "unauthorized" });
      m.auth.mockResolvedValue(makeSession({ id: "u2" }));
      expect(await blockSender("m1")).toEqual({ error: "unauthorized" });
    });

    it("creates a blocked fingerprint entry and revalidates", async () => {
      expect(await blockSender("m1")).toEqual({ success: true });
      expect(fakeDb.rows("BlockedFingerprint")).toHaveLength(1);
      expect(fakeDb.rows("BlockedFingerprint")[0]).toMatchObject({
        userId: "u1",
        fingerprint: "fp-x",
      });
      expect(m.revalidatePath).toHaveBeenCalledWith("/inbox");
      expect(m.revalidatePath).toHaveBeenCalledWith("/settings");
    });

    it("does not duplicate an existing block", async () => {
      fakeDb.seed("BlockedFingerprint", [{ id: "b1", userId: "u1", fingerprint: "fp-x" }]);
      await blockSender("m1");
      expect(fakeDb.rows("BlockedFingerprint")).toHaveLength(1);
    });
  });

  // ── deleteMessage ───────────────────────────────────────────────────

  describe("deleteMessage", () => {
    beforeEach(() => {
      fakeDb.seed("User", [
        makeUser({ id: "u1", username: "alice", privacySettings: { pinnedMessageId: "m1" } }),
      ]);
      fakeDb.seed("Message", [makeMessage({ id: "m1", recipientId: "u1" })]);
      m.auth.mockResolvedValue(makeSession({ id: "u1" }));
    });

    it("enforces auth, existence and ownership", async () => {
      m.auth.mockResolvedValue(null);
      expect(await deleteMessage("m1")).toEqual({ error: "unauthorized" });
      m.auth.mockResolvedValue(makeSession({ id: "u1" }));
      expect(await deleteMessage("missing")).toEqual({ error: "notFound" });
      m.auth.mockResolvedValue(makeSession({ id: "u2" }));
      expect(await deleteMessage("m1")).toEqual({ error: "unauthorized" });
    });

    it("soft-deletes for the recipient and clears a pin on it", async () => {
      expect(await deleteMessage("m1")).toEqual({ success: true });
      expect(fakeDb.rows("Message")[0].recipientDeleted).toBe(true);
      expect(fakeDb.rows("User")[0].privacySettings.pinnedMessageId).toBeNull();
      expect(m.revalidatePath).toHaveBeenCalledWith("/alice");
      expect(m.revalidatePath).toHaveBeenCalledWith("/inbox");
    });

    it("keeps a pin pointing to another message", async () => {
      fakeDb.rows("User")[0].privacySettings = { pinnedMessageId: "other" };
      await deleteMessage("m1");
      expect(fakeDb.rows("User")[0].privacySettings.pinnedMessageId).toBe("other");
    });
  });

  // ── fetchMessageCluesAction ─────────────────────────────────────────

  describe("fetchMessageCluesAction", () => {
    const clues = {
      device: "iPhone 📱",
      browser: "Apple Safari",
      timeOfDay: "x",
      country: "مصر 🇪🇬",
      isRecurring: false,
      messageCount: 1,
    };

    beforeEach(() => {
      fakeDb.seed("Message", [
        makeMessage({ id: "m1", recipientId: "u1", senderFingerprint: "fp-9" }),
      ]);
      m.auth.mockResolvedValue(makeSession({ id: "u1" }));
      m.getMessageClues.mockResolvedValue(clues);
    });

    it("rejects unauthenticated and unowned requests", async () => {
      m.auth.mockResolvedValue(null);
      expect(await fetchMessageCluesAction("m1")).toEqual({ success: false });
      m.auth.mockResolvedValue(makeSession({ id: "u2" }));
      expect(await fetchMessageCluesAction("m1")).toEqual({ success: false });
      expect(m.getMessageClues).not.toHaveBeenCalled();
    });

    it("returns clues for owned messages", async () => {
      expect(await fetchMessageCluesAction("m1")).toEqual({ success: true, clues });
      expect(m.getMessageClues).toHaveBeenCalledWith("m1", "u1", "fp-9");
    });
  });

  // ── fetchSentMessagesAction ─────────────────────────────────────────

  describe("fetchSentMessagesAction", () => {
    beforeEach(() => {
      fakeDb.seed("User", [
        makeUser({ id: "sender", username: "sender" }),
        makeUser({ id: "r1", username: "bob", email: "bob@example.com" }),
        makeUser({ id: "r2", username: null, email: "noname@example.com" }),
      ]);
      m.auth.mockResolvedValue(makeSession({ id: "sender" }));
    });

    it("returns an empty list when unauthenticated", async () => {
      m.auth.mockResolvedValue(null);
      expect(await fetchSentMessagesAction()).toEqual([]);
    });

    it("returns messages ordered by createdAt desc with resolved usernames", async () => {
      fakeDb.seed("Message", [
        makeMessage({
          id: "old",
          senderId: "sender",
          recipientId: "r1",
          createdAt: new Date("2026-01-01T00:00:00Z"),
        }),
        makeMessage({
          id: "new",
          senderId: "sender",
          recipientId: "r2",
          createdAt: new Date("2026-03-01T00:00:00Z"),
          replyContent: "reply",
          isReplyPublic: true,
        }),
        makeMessage({ id: "deleted", senderId: "sender", senderDeleted: true }),
      ]);

      const result = await fetchSentMessagesAction();
      expect(result.map((r) => r.id)).toEqual(["new", "old"]);
      expect(result[0]).toMatchObject({
        recipientUsername: "",
        replyContent: "reply",
        isReplyPublic: true,
      });
      expect(result[1].recipientUsername).toBe("bob");
      expect(result[0].createdAt).toBeInstanceOf(Date);
    });

    it("handles no sent messages without querying users", async () => {
      expect(await fetchSentMessagesAction()).toEqual([]);
      expect(fakeDb.calls.filter((c) => c.model === "User")).toHaveLength(0);
    });
  });

  // ── deleteSentForMe / deleteSentForEveryone ─────────────────────────

  describe("deleteSentForMe and deleteSentForEveryone", () => {
    beforeEach(() => {
      fakeDb.seed("Message", [makeMessage({ id: "m1", senderId: "u1", senderDeleted: false })]);
      m.auth.mockResolvedValue(makeSession({ id: "u1" }));
    });

    it("requires auth, existence and sender ownership", async () => {
      m.auth.mockResolvedValue(null);
      expect(await deleteSentForMe("m1")).toEqual({ error: "unauthorized" });
      expect(await deleteSentForEveryone("m1")).toEqual({ error: "unauthorized" });

      m.auth.mockResolvedValue(makeSession({ id: "u1" }));
      expect(await deleteSentForMe("missing")).toEqual({ error: "notFound" });
      expect(await deleteSentForEveryone("missing")).toEqual({ error: "notFound" });

      m.auth.mockResolvedValue(makeSession({ id: "someone-else" }));
      expect(await deleteSentForMe("m1")).toEqual({ error: "unauthorized" });
      expect(await deleteSentForEveryone("m1")).toEqual({ error: "unauthorized" });
    });

    it("soft-deletes for the sender only", async () => {
      m.auth.mockResolvedValue(makeSession({ id: "u1" }));
      expect(await deleteSentForMe("m1")).toEqual({ success: true });
      expect(fakeDb.rows("Message")).toHaveLength(1);
      expect(fakeDb.rows("Message")[0].senderDeleted).toBe(true);
      expect(m.revalidatePath).toHaveBeenCalledWith("/inbox");
    });

    it("hard-deletes for everyone", async () => {
      m.auth.mockResolvedValue(makeSession({ id: "u1" }));
      expect(await deleteSentForEveryone("m1")).toEqual({ success: true });
      expect(fakeDb.rows("Message")).toHaveLength(0);
      expect(m.revalidatePath).toHaveBeenCalledWith("/inbox");
    });
  });
});
