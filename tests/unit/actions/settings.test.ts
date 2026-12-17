import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { fakeDb } from "@/tests/helpers/fake-db";
import {
  FILE_BYTES,
  makeFile,
  makeFormData,
  makeSession,
  makeUser,
} from "@/tests/helpers/fixtures";

const m = vi.hoisted(() => ({
  auth: vi.fn(),
  revalidatePath: vi.fn(),
  uploadPublicAsset: vi.fn(),
  deletePublicAsset: vi.fn(),
}));

vi.mock("@/prisma/db", () => ({ db: fakeDb.db }));
vi.mock("@/auth", () => ({ auth: m.auth }));
vi.mock("next/cache", () => ({ revalidatePath: m.revalidatePath }));
vi.mock("@/lib/s3-client", () => ({
  uploadPublicAsset: m.uploadPublicAsset,
  deletePublicAsset: m.deletePublicAsset,
}));

import {
  addWordFilter,
  deleteWordFilter,
  removeAvatar,
  restoreGoogleAvatar,
  togglePinMessage,
  unblockSender,
  updateActivePrompt,
  updatePrivacySettings,
  updateProfile,
  updateProfileTheme,
  updateUsername,
  uploadAvatar,
  deleteWordFilter as removeWordFilter,
} from "@/actions/settings";

const GOOGLE_AVATAR = "https://lh3.googleusercontent.com/a/photo";

function resetMocks() {
  for (const fn of Object.values(m)) fn.mockReset();
  m.uploadPublicAsset.mockResolvedValue("https://cdn.test/avatar.png");
  m.deletePublicAsset.mockResolvedValue(true);
}

const avatarFd = (file: File | null) => {
  const fd = new FormData();
  if (file) fd.set("avatar", file);
  return fd;
};

describe("actions/settings", () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    fakeDb.reset();
    resetMocks();
    m.auth.mockResolvedValue(makeSession({ id: "u1", username: "alice" }));
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    errorSpy.mockRestore();
  });

  // ── updateProfile ───────────────────────────────────────────────────

  describe("updateProfile", () => {
    it("requires auth", async () => {
      m.auth.mockResolvedValue(null);
      expect(await updateProfile(null, makeFormData({ bio: "hi" }))).toEqual({
        error: "unauthorized",
      });
    });

    it("rejects bios over 300 chars", async () => {
      expect(await updateProfile(null, makeFormData({ bio: "a".repeat(301) }))).toEqual({
        error: "bioTooLong",
      });
    });

    it("saves the trimmed bio and revalidates", async () => {
      fakeDb.seed("User", [makeUser({ id: "u1", username: "alice" })]);
      expect(await updateProfile(null, makeFormData({ bio: "  hello  " }))).toEqual({
        success: true,
        message: "profileUpdated",
      });
      expect(fakeDb.rows("User")[0].bio).toBe("hello");
      expect(m.revalidatePath).toHaveBeenCalledWith("/alice");
      expect(m.revalidatePath).toHaveBeenCalledWith("/settings");
    });

    it("stores null for an empty bio and still updates", async () => {
      fakeDb.seed("User", [makeUser({ id: "u1", bio: "old" })]);
      await updateProfile(null, makeFormData({}));
      expect(fakeDb.rows("User")[0].bio).toBeNull();
    });
  });

  // ── updateUsername ──────────────────────────────────────────────────

  describe("updateUsername", () => {
    const fd = (username: string) => makeFormData({ username });

    beforeEach(() => {
      fakeDb.seed("User", [
        makeUser({ id: "u1", username: "alice", privacySettings: { theme: "default" } }),
        makeUser({ id: "u2", username: "taken", email: "t@example.com" }),
      ]);
    });

    it("requires auth", async () => {
      m.auth.mockResolvedValue(null);
      expect(await updateUsername(null, fd("new_name"))).toEqual({ error: "unauthorized" });
    });

    it("validates presence, format and reserved names", async () => {
      expect(await updateUsername(null, fd("   "))).toEqual({ error: "usernameRequired" });
      expect(await updateUsername(null, fd("ab"))).toEqual({ error: "usernameInvalid" });
      expect(await updateUsername(null, fd("bad name"))).toEqual({ error: "usernameInvalid" });
      expect(await updateUsername(null, fd("Admin"))).toEqual({ error: "usernameInvalid" });
      expect(await updateUsername(null, fd("settings"))).toEqual({ error: "usernameInvalid" });
    });

    it("returns unauthorized when the user row is missing", async () => {
      fakeDb.reset();
      expect(await updateUsername(null, fd("new_name"))).toEqual({ error: "unauthorized" });
    });

    it("rejects the same username case-insensitively", async () => {
      fakeDb.rows("User")[0].username = "Alice";
      expect(await updateUsername(null, fd("alice"))).toEqual({ error: "sameUsername" });
    });

    it("rejects usernames taken by another user", async () => {
      expect(await updateUsername(null, fd("taken"))).toEqual({ error: "usernameTaken" });
    });

    it("enforces the 30-day cooldown and reports remaining days", async () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-06-01T00:00:00.000Z"));
      const fiveDaysAgo = new Date("2026-05-27T00:00:00.000Z").toISOString();
      fakeDb.rows("User")[0].privacySettings = { lastUsernameChange: fiveDaysAgo };

      expect(await updateUsername(null, fd("newname"))).toEqual({
        error: "usernameCooldownActive",
        message: "25",
      });
    });

    it("allows a change after the cooldown expires", async () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-06-01T00:00:00.000Z"));
      const longAgo = new Date("2026-04-01T00:00:00.000Z").toISOString();
      fakeDb.rows("User")[0].privacySettings = { lastUsernameChange: longAgo };

      const result = await updateUsername(null, fd("newname"));
      expect(result).toEqual({
        success: true,
        message: "usernameUpdated",
        data: { newUsername: "newname" },
      });
    });

    it("updates the username, records the timestamp, preserves privacy and revalidates", async () => {
      const result = await updateUsername(null, fd("newname"));
      expect(result?.success).toBe(true);
      expect(fakeDb.rows("User")[0].username).toBe("newname");
      expect(fakeDb.rows("User")[0].privacySettings).toMatchObject({ theme: "default" });
      expect(typeof fakeDb.rows("User")[0].privacySettings.lastUsernameChange).toBe("string");

      expect(m.revalidatePath).toHaveBeenCalledWith("/alice");
      expect(m.revalidatePath).toHaveBeenCalledWith("/newname");
      expect(m.revalidatePath).toHaveBeenCalledWith("/settings");
      expect(m.revalidatePath).toHaveBeenCalledWith("/inbox");
    });
  });

  // ── uploadAvatar ────────────────────────────────────────────────────

  describe("uploadAvatar", () => {
    beforeEach(() => {
      fakeDb.seed("User", [
        makeUser({ id: "u1", username: "alice", avatarUrl: null, privacySettings: { theme: "midnight" } }),
      ]);
    });

    it("requires auth", async () => {
      m.auth.mockResolvedValue(null);
      expect(await uploadAvatar(null, avatarFd(null))).toEqual({ error: "unauthorized" });
    });

    it("surfaces upload validation errors", async () => {
      expect(await uploadAvatar(null, avatarFd(null))).toEqual({ error: "noFileUploaded" });

      const wrongType = makeFile(FILE_BYTES.png, "application/pdf", "a.pdf");
      expect(await uploadAvatar(null, avatarFd(wrongType))).toEqual({ error: "invalidFileType" });

      const spoofed = makeFile(new TextEncoder().encode("nope"), "image/png", "a.png");
      expect(await uploadAvatar(null, avatarFd(spoofed))).toEqual({ error: "invalidFileType" });

      const huge = makeFile(new Uint8Array(5 * 1024 * 1024 + 1), "image/png", "a.png");
      expect(await uploadAvatar(null, avatarFd(huge))).toEqual({ error: "fileTooLarge" });
    });

    it("returns unauthorized when the user row is missing", async () => {
      fakeDb.reset();
      const file = makeFile(FILE_BYTES.png, "image/png", "a.png");
      expect(await uploadAvatar(null, avatarFd(file))).toEqual({ error: "unauthorized" });
    });

    it("returns storageUnavailable when the upload fails", async () => {
      m.uploadPublicAsset.mockRejectedValue(new Error("s3 down"));
      const file = makeFile(FILE_BYTES.png, "image/png", "a.png");
      expect(await uploadAvatar(null, avatarFd(file))).toEqual({ error: "storageUnavailable" });
    });

    it("uploads the avatar, updates the user and revalidates", async () => {
      m.auth.mockResolvedValue(makeSession({ id: "u1", username: "alice", image: GOOGLE_AVATAR }));
      const file = makeFile(FILE_BYTES.png, "image/png", "a.png");

      const result = await uploadAvatar(null, avatarFd(file));
      expect(result).toEqual({
        success: true,
        message: "avatarUploaded",
        data: { avatarUrl: "https://cdn.test/avatar.png" },
      });
      expect(m.uploadPublicAsset).toHaveBeenCalledWith(
        expect.objectContaining({
          key: expect.stringMatching(/^avatars\/u1\/[^/]+\.png$/),
          contentType: "image/png",
        }),
      );
      expect(fakeDb.rows("User")[0]).toMatchObject({
        avatarUrl: "https://cdn.test/avatar.png",
        privacySettings: { theme: "midnight", googleAvatarUrl: GOOGLE_AVATAR },
      });
      expect(m.revalidatePath).toHaveBeenCalledWith("/alice");
      expect(m.revalidatePath).toHaveBeenCalledWith("/settings");
    });

    it("captures a Google avatar from the existing user avatarUrl", async () => {
      fakeDb.rows("User")[0].avatarUrl = GOOGLE_AVATAR;
      const file = makeFile(FILE_BYTES.png, "image/png", "a.png");
      await uploadAvatar(null, avatarFd(file));
      expect(fakeDb.rows("User")[0].privacySettings.googleAvatarUrl).toBe(GOOGLE_AVATAR);
    });

    it("does not record a Google avatar when the previous avatar is custom", async () => {
      fakeDb.rows("User")[0].avatarUrl = "https://cdn.test/custom.png";
      const file = makeFile(FILE_BYTES.png, "image/png", "a.png");
      await uploadAvatar(null, avatarFd(file));
      expect(fakeDb.rows("User")[0].privacySettings).toEqual({ theme: "midnight" });
    });

    it("rolls back the uploaded asset when the DB update fails", async () => {
      fakeDb.failNext("User", "update", new Error("db down"));
      const file = makeFile(FILE_BYTES.png, "image/png", "a.png");
      await expect(uploadAvatar(null, avatarFd(file))).rejects.toThrow("db down");
      expect(m.deletePublicAsset).toHaveBeenCalledWith("https://cdn.test/avatar.png");
    });
  });

  // ── restoreGoogleAvatar ─────────────────────────────────────────────

  describe("restoreGoogleAvatar", () => {
    it("requires auth and an existing user", async () => {
      m.auth.mockResolvedValue(null);
      expect(await restoreGoogleAvatar()).toEqual({ error: "unauthorized" });

      m.auth.mockResolvedValue(makeSession({ id: "u1" }));
      expect(await restoreGoogleAvatar()).toEqual({ error: "unauthorized" });
    });

    it("restores the saved googleAvatarUrl", async () => {
      m.auth.mockResolvedValue(makeSession({ id: "u1", username: "alice", image: null }));
      fakeDb.seed("User", [
        makeUser({
          id: "u1",
          username: "alice",
          avatarUrl: "https://cdn.test/custom.png",
          privacySettings: { googleAvatarUrl: GOOGLE_AVATAR },
        }),
      ]);

      expect(await restoreGoogleAvatar()).toEqual({
        success: true,
        message: "googleAvatarRestored",
        data: { avatarUrl: GOOGLE_AVATAR },
      });
      expect(fakeDb.rows("User")[0].avatarUrl).toBe(GOOGLE_AVATAR);
      expect(m.revalidatePath).toHaveBeenCalledWith("/alice");
      expect(m.revalidatePath).toHaveBeenCalledWith("/settings");
    });

    it("discovers the Google avatar from the session image", async () => {
      m.auth.mockResolvedValue(makeSession({ id: "u1", username: "alice", image: GOOGLE_AVATAR }));
      fakeDb.seed("User", [makeUser({ id: "u1", username: "alice", privacySettings: { theme: "x" } })]);

      const result = await restoreGoogleAvatar();
      expect(result?.success).toBe(true);
      expect(fakeDb.rows("User")[0].privacySettings).toEqual({
        theme: "x",
        googleAvatarUrl: GOOGLE_AVATAR,
      });
    });

    it("discovers the Google avatar from the existing user avatarUrl", async () => {
      m.auth.mockResolvedValue(makeSession({ id: "u1", username: "alice", image: null }));
      fakeDb.seed("User", [makeUser({ id: "u1", username: "alice", avatarUrl: GOOGLE_AVATAR })]);

      expect((await restoreGoogleAvatar())?.success).toBe(true);
    });

    it("returns noGoogleAvatarFound when none exists", async () => {
      m.auth.mockResolvedValue(makeSession({ id: "u1", username: "alice", image: null }));
      fakeDb.seed("User", [
        makeUser({ id: "u1", username: "alice", avatarUrl: "https://cdn.test/custom.png" }),
      ]);
      expect(await restoreGoogleAvatar()).toEqual({ error: "noGoogleAvatarFound" });
    });
  });

  // ── removeAvatar ────────────────────────────────────────────────────

  describe("removeAvatar", () => {
    it("requires auth and an existing user", async () => {
      m.auth.mockResolvedValue(null);
      expect(await removeAvatar()).toEqual({ error: "unauthorized" });

      m.auth.mockResolvedValue(makeSession({ id: "u1" }));
      expect(await removeAvatar()).toEqual({ error: "unauthorized" });
    });

    it("removes the avatar and preserves the Google avatar fallback", async () => {
      m.auth.mockResolvedValue(makeSession({ id: "u1", username: "alice", image: GOOGLE_AVATAR }));
      fakeDb.seed("User", [
        makeUser({ id: "u1", username: "alice", avatarUrl: "https://cdn.test/a.png", privacySettings: { theme: "sunset" } }),
      ]);

      expect(await removeAvatar()).toEqual({ success: true, message: "avatarRemoved" });
      expect(fakeDb.rows("User")[0].avatarUrl).toBeNull();
      expect(fakeDb.rows("User")[0].privacySettings).toEqual({
        theme: "sunset",
        googleAvatarUrl: GOOGLE_AVATAR,
      });
      expect(m.revalidatePath).toHaveBeenCalledWith("/alice");
    });

    it("keeps an existing googleAvatarUrl without adding new keys", async () => {
      m.auth.mockResolvedValue(makeSession({ id: "u1", username: "alice", image: null }));
      fakeDb.seed("User", [
        makeUser({
          id: "u1",
          username: "alice",
          avatarUrl: "https://cdn.test/a.png",
          privacySettings: { googleAvatarUrl: GOOGLE_AVATAR },
        }),
      ]);
      await removeAvatar();
      expect(fakeDb.rows("User")[0].privacySettings).toEqual({ googleAvatarUrl: GOOGLE_AVATAR });
    });
  });

  // ── updatePrivacySettings ───────────────────────────────────────────

  describe("updatePrivacySettings", () => {
    beforeEach(() => {
      fakeDb.seed("User", [
        makeUser({ id: "u1", username: "alice", privacySettings: { theme: "midnight" } }),
      ]);
    });

    it("requires auth", async () => {
      m.auth.mockResolvedValue(null);
      expect(await updatePrivacySettings(null, makeFormData({}))).toEqual({
        error: "unauthorized",
      });
    });

    it("sets both toggles to true when checked", async () => {
      const result = await updatePrivacySettings(
        null,
        makeFormData({ acceptMessages: "on", emailNotifications: "on" }),
      );
      expect(result).toEqual({ success: true, message: "privacyUpdated" });
      expect(fakeDb.rows("User")[0].privacySettings).toEqual({
        theme: "midnight",
        acceptMessages: true,
        emailNotifications: true,
      });
      expect(m.revalidatePath).toHaveBeenCalledWith("/settings");
    });

    it("sets both toggles to false when unchecked", async () => {
      await updatePrivacySettings(null, makeFormData({}));
      expect(fakeDb.rows("User")[0].privacySettings).toMatchObject({
        acceptMessages: false,
        emailNotifications: false,
      });
    });
  });

  // ── addWordFilter / deleteWordFilter ────────────────────────────────

  describe("word filters", () => {
    beforeEach(() => {
      fakeDb.seed("User", [makeUser({ id: "u1" })]);
      fakeDb.seed("WordFilter", [
        { id: "w1", userId: "u1", word: "badword" },
        { id: "w2", userId: "u2", word: "otheruser" },
      ]);
    });

    it("requires auth for both actions", async () => {
      m.auth.mockResolvedValue(null);
      expect(await addWordFilter(null, makeFormData({ word: "spam" }))).toEqual({
        error: "unauthorized",
      });
      expect(await removeWordFilter("w1")).toEqual({ error: "unauthorized" });
    });

    it("validates word length", async () => {
      expect(await addWordFilter(null, makeFormData({ word: "a" }))).toEqual({
        error: "wordTooShort",
      });
      expect(await addWordFilter(null, makeFormData({ word: "   " }))).toEqual({
        error: "wordTooShort",
      });
      expect(await addWordFilter(null, makeFormData({ word: "a".repeat(51) }))).toEqual({
        error: "wordTooLong",
      });
    });

    it("rejects duplicate words for the same user", async () => {
      expect(await addWordFilter(null, makeFormData({ word: "BADWORD" }))).toEqual({
        error: "wordAlreadyExists",
      });
    });

    it("adds a lowercased trimmed word", async () => {
      const result = await addWordFilter(null, makeFormData({ word: "  Spammy  " }));
      expect(result).toEqual({ success: true, message: "wordAdded" });
      expect(fakeDb.rows("WordFilter").some((r) => r.userId === "u1" && r.word === "spammy")).toBe(
        true,
      );
      expect(m.revalidatePath).toHaveBeenCalledWith("/settings");
    });

    it("prevents deleting another user's filter and deletes owned filters", async () => {
      expect(await removeWordFilter("w2")).toEqual({ error: "unauthorized" });
      expect(await removeWordFilter("missing")).toEqual({ error: "unauthorized" });

      expect(await removeWordFilter("w1")).toEqual({ success: true, message: "wordDeleted" });
      expect(fakeDb.rows("WordFilter").some((r) => r.id === "w1")).toBe(false);
    });
  });

  // ── unblockSender ───────────────────────────────────────────────────

  describe("unblockSender", () => {
    beforeEach(() => {
      fakeDb.seed("BlockedFingerprint", [
        { id: "b1", userId: "u1", fingerprint: "fp1" },
        { id: "b2", userId: "u2", fingerprint: "fp2" },
      ]);
    });

    it("requires auth and ownership", async () => {
      m.auth.mockResolvedValue(null);
      expect(await unblockSender("b1")).toEqual({ error: "unauthorized" });
      m.auth.mockResolvedValue(makeSession({ id: "u1" }));
      expect(await unblockSender("b2")).toEqual({ error: "unauthorized" });
      expect(await unblockSender("missing")).toEqual({ error: "unauthorized" });
    });

    it("deletes an owned block and revalidates", async () => {
      expect(await unblockSender("b1")).toEqual({ success: true, message: "senderUnblocked" });
      expect(fakeDb.rows("BlockedFingerprint").map((r) => r.id)).toEqual(["b2"]);
      expect(m.revalidatePath).toHaveBeenCalledWith("/settings");
    });
  });

  // ── updateProfileTheme ──────────────────────────────────────────────

  describe("updateProfileTheme", () => {
    beforeEach(() => {
      fakeDb.seed("User", [
        makeUser({ id: "u1", username: "alice", privacySettings: { theme: "default", pinnedMessageId: "m1" } }),
      ]);
    });

    it("requires auth and validates the theme id", async () => {
      m.auth.mockResolvedValue(null);
      expect(await updateProfileTheme("midnight")).toEqual({ error: "unauthorized" });

      m.auth.mockResolvedValue(makeSession({ id: "u1", username: "alice" }));
      expect(await updateProfileTheme("neon")).toEqual({ error: "invalidTheme" });
    });

    it.each(["default", "midnight", "sunset", "cyberpunk", "minimal"])(
      "accepts theme %s",
      async (theme) => {
        m.auth.mockResolvedValue(makeSession({ id: "u1", username: "alice" }));
        expect(await updateProfileTheme(theme)).toEqual({
          success: true,
          message: "themeUpdated",
        });
        expect(fakeDb.rows("User")[0].privacySettings).toMatchObject({
          theme,
          pinnedMessageId: "m1",
        });
      },
    );

    it("revalidates the profile and settings pages", async () => {
      m.auth.mockResolvedValue(makeSession({ id: "u1", username: "alice" }));
      await updateProfileTheme("sunset");
      expect(m.revalidatePath).toHaveBeenCalledWith("/alice");
      expect(m.revalidatePath).toHaveBeenCalledWith("/settings");
    });
  });

  // ── updateActivePrompt ──────────────────────────────────────────────

  describe("updateActivePrompt", () => {
    beforeEach(() => {
      fakeDb.seed("User", [
        makeUser({ id: "u1", username: "alice", privacySettings: { theme: "default" } }),
      ]);
    });

    it("requires auth", async () => {
      m.auth.mockResolvedValue(null);
      expect(await updateActivePrompt("hi")).toEqual({ error: "unauthorized" });
    });

    it("saves a trimmed prompt truncated to 150 chars", async () => {
      const long = "  " + "x".repeat(200) + "  ";
      const result = await updateActivePrompt(long);
      expect(result).toEqual({ success: true, message: "promptUpdated" });
      expect(fakeDb.rows("User")[0].privacySettings).toEqual({
        theme: "default",
        activePrompt: "x".repeat(150),
      });
      expect(m.revalidatePath).toHaveBeenCalledWith("/alice");
      expect(m.revalidatePath).toHaveBeenCalledWith("/settings");
    });

    it("clears the prompt when null", async () => {
      fakeDb.rows("User")[0].privacySettings = { activePrompt: "old" };
      await updateActivePrompt(null);
      expect(fakeDb.rows("User")[0].privacySettings.activePrompt).toBeNull();
    });
  });

  // ── togglePinMessage ────────────────────────────────────────────────

  describe("togglePinMessage", () => {
    beforeEach(() => {
      fakeDb.seed("User", [
        makeUser({ id: "u1", username: "alice", privacySettings: { theme: "default" } }),
      ]);
    });

    it("requires auth", async () => {
      m.auth.mockResolvedValue(null);
      expect(await togglePinMessage("m1")).toEqual({ error: "unauthorized" });
    });

    it("pins then unpins the same message", async () => {
      expect(await togglePinMessage("m1")).toEqual({
        success: true,
        data: { pinnedMessageId: "m1" },
      });
      expect(fakeDb.rows("User")[0].privacySettings).toEqual({
        theme: "default",
        pinnedMessageId: "m1",
      });
      expect(m.revalidatePath).toHaveBeenCalledWith("/alice");
      expect(m.revalidatePath).toHaveBeenCalledWith("/inbox");

      expect(await togglePinMessage("m1")).toEqual({
        success: true,
        data: { pinnedMessageId: null },
      });
      expect(fakeDb.rows("User")[0].privacySettings.pinnedMessageId).toBeNull();
    });

    it("switches the pin to a different message", async () => {
      fakeDb.rows("User")[0].privacySettings.pinnedMessageId = "m1";
      const result = await togglePinMessage("m2");
      expect(result).toEqual({ success: true, data: { pinnedMessageId: "m2" } });
    });
  });
});
