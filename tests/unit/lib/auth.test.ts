import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { fakeDb } from "@/tests/helpers/fake-db";
import { makeUser } from "@/tests/helpers/fixtures";

const { getSessionMock } = vi.hoisted(() => ({ getSessionMock: vi.fn() }));

vi.mock("@/lib/auth/server", () => ({
  auth: { getSession: getSessionMock },
}));
vi.mock("@/prisma/db", () => ({ db: fakeDb.db }));

import { auth } from "@/auth";

const neonSession = (user: Record<string, unknown>) => ({
  data: {
    user: {
      id: "neon-1",
      email: "neon@example.com",
      name: "Neon User",
      image: null,
      ...user,
    },
    session: { token: "sess" },
  },
});

describe("auth() session synchronization", () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    fakeDb.reset();
    getSessionMock.mockReset();
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
  });

  it("returns null when there is no Neon user", async () => {
    getSessionMock.mockResolvedValue({ data: { user: null, session: null } });
    expect(await auth()).toBeNull();
  });

  it("returns null and logs when getSession throws", async () => {
    getSessionMock.mockRejectedValue(new Error("network"));
    expect(await auth()).toBeNull();
    expect(errorSpy).toHaveBeenCalled();
  });

  it("returns session data for an existing app user", async () => {
    fakeDb.seed("User", [
      makeUser({ id: "neon-1", email: "neon@example.com", username: "appuser", avatarUrl: "custom.png" }),
    ]);
    getSessionMock.mockResolvedValue(neonSession({ image: null }));

    const result = await auth();
    expect(result?.user).toMatchObject({
      id: "neon-1",
      email: "neon@example.com",
      username: "appuser",
      name: "Neon User",
      avatarUrl: "custom.png",
    });
  });

  it("falls back to finding the user by email when id does not match", async () => {
    fakeDb.seed("User", [
      makeUser({ id: "legacy-id", email: "neon@example.com", username: "legacy" }),
    ]);
    getSessionMock.mockResolvedValue(neonSession({}));

    const result = await auth();
    expect(result?.user.id).toBe("legacy-id");
    expect(result?.user.username).toBe("legacy");
  });

  it("syncs the Google avatar into privacySettings without overwriting a custom avatar", async () => {
    fakeDb.seed("User", [
      makeUser({
        id: "neon-1",
        email: "neon@example.com",
        username: "alice",
        avatarUrl: "https://cdn.test/custom.png",
        privacySettings: { theme: "default" },
      }),
    ]);
    const googleImage = "https://lh3.googleusercontent.com/a/photo";
    getSessionMock.mockResolvedValue(neonSession({ image: googleImage }));

    const result = await auth();
    const stored = fakeDb.rows("User").find((u) => u.id === "neon-1")!;
    expect(stored.privacySettings).toEqual({ theme: "default", googleAvatarUrl: googleImage });
    expect(stored.avatarUrl).toBe("https://cdn.test/custom.png");
    expect(result?.user.avatarUrl).toBe("https://cdn.test/custom.png");
  });

  it("auto-assigns the Google avatar when the user has no avatar", async () => {
    fakeDb.seed("User", [
      makeUser({ id: "neon-1", email: "neon@example.com", username: "alice", avatarUrl: null }),
    ]);
    const googleImage = "https://lh3.googleusercontent.com/a/photo";
    getSessionMock.mockResolvedValue(neonSession({ image: googleImage }));

    const result = await auth();
    const stored = fakeDb.rows("User").find((u) => u.id === "neon-1")!;
    expect(stored.avatarUrl).toBe(googleImage);
    expect(stored.privacySettings).toEqual({ googleAvatarUrl: googleImage });
    expect(result?.user.avatarUrl).toBe(googleImage);
  });

  it("does not update when privacySettings already has the same Google avatar and no other changes", async () => {
    const googleImage = "https://lh3.googleusercontent.com/a/photo";
    fakeDb.seed("User", [
      makeUser({
        id: "neon-1",
        email: "neon@example.com",
        username: "alice",
        avatarUrl: "https://cdn.test/custom.png",
        privacySettings: { googleAvatarUrl: googleImage },
      }),
    ]);
    getSessionMock.mockResolvedValue(neonSession({ image: googleImage }));

    await auth();
    expect(fakeDb.calls.filter((c) => c.model === "User" && c.method === "update")).toHaveLength(0);
  });

  it("creates a first-time user profile from a Google login", async () => {
    const googleImage = "https://lh3.googleusercontent.com/a/photo";
    getSessionMock.mockResolvedValue(neonSession({ image: googleImage }));

    const result = await auth();
    const stored = fakeDb.rows("User");
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({
      id: "neon-1",
      email: "neon@example.com",
      avatarUrl: googleImage,
      privacySettings: { googleAvatarUrl: googleImage },
      username: null,
    });
    expect(result?.user.username).toBeNull();
    expect(result?.user.avatarUrl).toBe(googleImage);
  });

  it("creates a first-time user without privacySettings when there is no Google image", async () => {
    getSessionMock.mockResolvedValue(neonSession({ image: null }));
    const result = await auth();
    const stored = fakeDb.rows("User")[0];
    expect(stored.privacySettings).toBeNull();
    expect(stored.avatarUrl).toBeNull();
    expect(result?.user.avatarUrl).toBeNull();
  });

  it("returns a fallback user when there is no email and no db user", async () => {
    getSessionMock.mockResolvedValue({
      data: {
        user: { id: "neon-9", email: null, name: "NoEmail", image: null },
        session: {},
      },
    });
    const result = await auth();
    expect(fakeDb.rows("User")).toHaveLength(0);
    expect(result?.user).toMatchObject({ id: "neon-9", username: null, email: null });
  });
});
