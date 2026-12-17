import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { fakeDb } from "@/tests/helpers/fake-db";
import { makeFormData, makeSession, makeUser } from "@/tests/helpers/fixtures";

const m = vi.hoisted(() => ({
  auth: vi.fn(),
  signUpEmail: vi.fn(),
  signInEmail: vi.fn(),
  signInSocial: vi.fn(),
  signOut: vi.fn(),
  redirect: vi.fn(),
}));

vi.mock("@/prisma/db", () => ({ db: fakeDb.db }));
vi.mock("@/auth", () => ({
  auth: m.auth,
  neonAuth: {
    signUp: { email: m.signUpEmail },
    signIn: { email: m.signInEmail, social: m.signInSocial },
    signOut: m.signOut,
  },
}));
vi.mock("next/navigation", () => ({ redirect: m.redirect }));

import {
  checkUsernameAvailable,
  completeUsername,
  registerUser,
  signInWithCredentials,
  signInWithGoogle,
  signOutAction,
} from "@/actions/users";

function resetMocks() {
  for (const fn of Object.values(m)) fn.mockReset();
  m.redirect.mockImplementation((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  });
}

describe("actions/users", () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    fakeDb.reset();
    resetMocks();
    vi.stubEnv("AUTH_URL", "https://app.test");
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    errorSpy.mockRestore();
  });

  // ── registerUser ────────────────────────────────────────────────────

  describe("registerUser", () => {
    const fd = (overrides: Record<string, string> = {}) =>
      makeFormData({
        username: "newuser",
        email: "New@Example.com",
        password: "password123",
        ...overrides,
      });

    it("requires all fields", async () => {
      expect(await registerUser(null, fd({ username: "" }))).toEqual({
        error: "allFieldsRequired",
      });
      expect(await registerUser(null, fd({ email: "" }))).toEqual({
        error: "allFieldsRequired",
      });
      expect(await registerUser(null, fd({ password: "" }))).toEqual({
        error: "allFieldsRequired",
      });
    });

    it("validates username format and reserved names", async () => {
      expect(await registerUser(null, fd({ username: "ab" }))).toEqual({
        error: "usernameInvalid",
      });
      expect(await registerUser(null, fd({ username: "bad name" }))).toEqual({
        error: "usernameInvalid",
      });
      expect(await registerUser(null, fd({ username: "Inbox" }))).toEqual({
        error: "usernameInvalid",
      });
    });

    it("requires passwords of at least 8 characters", async () => {
      expect(await registerUser(null, fd({ password: "1234567" }))).toEqual({
        error: "passwordTooShort",
      });
    });

    it("checks username and email uniqueness", async () => {
      fakeDb.seed("User", [
        makeUser({ id: "u1", username: "newuser", email: "other@example.com" }),
      ]);
      expect(await registerUser(null, fd())).toEqual({ error: "usernameTaken" });

      fakeDb.reset();
      fakeDb.seed("User", [
        makeUser({ id: "u1", username: "other", email: "new@example.com" }),
      ]);
      expect(await registerUser(null, fd())).toEqual({ error: "emailExists" });
      expect(m.signUpEmail).not.toHaveBeenCalled();
    });

    it("maps Neon Auth sign-up errors", async () => {
      m.signUpEmail.mockResolvedValue({ data: null, error: { message: "User already exists" } });
      expect(await registerUser(null, fd())).toEqual({ error: "emailExists" });

      m.signUpEmail.mockResolvedValue({ data: null, error: { message: "service unavailable" } });
      expect(await registerUser(null, fd())).toEqual({ error: "service unavailable" });

      m.signUpEmail.mockResolvedValue({ data: null, error: null });
      expect(await registerUser(null, fd())).toEqual({ error: "registerError" });
    });

    it("creates the DB profile and redirects to /inbox", async () => {
      m.signUpEmail.mockResolvedValue({
        data: { user: { id: "neon-1", email: "new@example.com", image: "https://img.test/a.png" } },
        error: null,
      });

      await expect(registerUser(null, fd())).rejects.toThrow("NEXT_REDIRECT:/inbox");

      expect(m.signUpEmail).toHaveBeenCalledWith({
        email: "new@example.com",
        password: "password123",
        name: "newuser",
      });
      expect(fakeDb.rows("User")[0]).toMatchObject({
        id: "neon-1",
        email: "new@example.com",
        username: "newuser",
        avatarUrl: "https://img.test/a.png",
      });
    });

    it("stores null avatarUrl when Neon returns no image", async () => {
      m.signUpEmail.mockResolvedValue({
        data: { user: { id: "neon-2", email: "new@example.com", image: null } },
        error: null,
      });
      await expect(registerUser(null, fd())).rejects.toThrow("NEXT_REDIRECT:/inbox");
      expect(fakeDb.rows("User")[0].avatarUrl).toBeNull();
    });
  });

  // ── signInWithCredentials ───────────────────────────────────────────

  describe("signInWithCredentials", () => {
    const fd = () =>
      makeFormData({ email: "User@Example.com", password: "password123" });

    it("requires email and password", async () => {
      expect(await signInWithCredentials(null, makeFormData({ email: "", password: "x" }))).toEqual({
        error: "allFieldsRequired",
      });
      expect(await signInWithCredentials(null, makeFormData({ email: "a@b.com", password: "" }))).toEqual({
        error: "allFieldsRequired",
      });
    });

    it("returns loginError on auth failure", async () => {
      m.signInEmail.mockResolvedValue({ data: null, error: { message: "bad creds" } });
      expect(await signInWithCredentials(null, fd())).toEqual({ error: "loginError" });

      m.signInEmail.mockResolvedValue({ data: { user: null }, error: null });
      expect(await signInWithCredentials(null, fd())).toEqual({ error: "loginError" });
    });

    it("logs in an existing user without creating a profile and redirects", async () => {
      fakeDb.seed("User", [makeUser({ id: "neon-1", email: "user@example.com", username: "alice" })]);
      m.signInEmail.mockResolvedValue({
        data: { user: { id: "neon-1", email: "user@example.com" } },
        error: null,
      });

      await expect(signInWithCredentials(null, fd())).rejects.toThrow("NEXT_REDIRECT:/inbox");
      expect(fakeDb.rows("User")).toHaveLength(1);
      expect(m.signInEmail).toHaveBeenCalledWith({
        email: "user@example.com",
        password: "password123",
      });
    });

    it("does not create a duplicate when an existing profile matches by email", async () => {
      fakeDb.seed("User", [makeUser({ id: "legacy", email: "user@example.com" })]);
      m.signInEmail.mockResolvedValue({
        data: { user: { id: "neon-1", email: "user@example.com" } },
        error: null,
      });

      await expect(signInWithCredentials(null, fd())).rejects.toThrow("NEXT_REDIRECT:/inbox");
      expect(fakeDb.rows("User")).toHaveLength(1);
    });

    it("creates a minimal profile for new OAuth/credential users", async () => {
      m.signInEmail.mockResolvedValue({
        data: { user: { id: "neon-new", email: "user@example.com" } },
        error: null,
      });

      await expect(signInWithCredentials(null, fd())).rejects.toThrow("NEXT_REDIRECT:/inbox");
      expect(fakeDb.rows("User")).toHaveLength(1);
      expect(fakeDb.rows("User")[0]).toMatchObject({
        id: "neon-new",
        email: "user@example.com",
        username: null,
      });
    });
  });

  // ── signInWithGoogle / signOutAction ────────────────────────────────

  describe("signInWithGoogle", () => {
    it("redirects to the provider URL returned by Neon Auth", async () => {
      m.signInSocial.mockResolvedValue({ data: { url: "https://accounts.google.com/o/oauth2" } });

      await expect(signInWithGoogle()).rejects.toThrow(
        "NEXT_REDIRECT:https://accounts.google.com/o/oauth2",
      );
      expect(m.signInSocial).toHaveBeenCalledWith({
        provider: "google",
        callbackURL: "https://app.test/inbox",
      });
    });

    it("resolves without redirecting when no URL is returned", async () => {
      m.signInSocial.mockResolvedValue({ data: null });
      await expect(signInWithGoogle()).resolves.toBeUndefined();
      expect(m.redirect).not.toHaveBeenCalled();
    });

    it("redirects to /login?error=oauth_failed when initiation throws", async () => {
      m.signInSocial.mockRejectedValue(new Error("provider down"));
      await expect(signInWithGoogle()).rejects.toThrow(
        "NEXT_REDIRECT:/login?error=oauth_failed",
      );
      expect(m.redirect).toHaveBeenCalledWith("/login?error=oauth_failed");
    });

    it("falls back to localhost when AUTH_URL is not configured", async () => {
      vi.stubEnv("AUTH_URL", "");
      m.signInSocial.mockResolvedValue({ data: { url: "https://provider" } });
      await expect(signInWithGoogle()).rejects.toThrow("NEXT_REDIRECT:https://provider");
      expect(m.signInSocial).toHaveBeenCalledWith({
        provider: "google",
        callbackURL: "http://localhost:3000/inbox",
      });
    });
  });

  describe("signOutAction", () => {
    it("signs out and redirects home", async () => {
      await expect(signOutAction()).rejects.toThrow("NEXT_REDIRECT:/");
      expect(m.signOut).toHaveBeenCalledTimes(1);
    });
  });

  // ── completeUsername ────────────────────────────────────────────────

  describe("completeUsername", () => {
    const fd = (username: string) => makeFormData({ username });

    it("requires authentication", async () => {
      m.auth.mockResolvedValue(null);
      expect(await completeUsername(null, fd("alice"))).toEqual({ error: "unauthorized" });
    });

    it("validates the username format and reserved names", async () => {
      m.auth.mockResolvedValue(makeSession({ id: "u1", username: null }));
      expect(await completeUsername(null, fd(""))).toEqual({ error: "usernameInvalid" });
      expect(await completeUsername(null, fd("ab"))).toEqual({ error: "usernameInvalid" });
      expect(await completeUsername(null, fd("Api"))).toEqual({ error: "usernameInvalid" });
    });

    it("rejects usernames owned by another user", async () => {
      m.auth.mockResolvedValue(makeSession({ id: "u1", username: null }));
      fakeDb.seed("User", [makeUser({ id: "u2", username: "taken" })]);
      expect(await completeUsername(null, fd("taken"))).toEqual({ error: "usernameTaken" });
    });

    it("allows keeping a username already owned by the current user", async () => {
      m.auth.mockResolvedValue(makeSession({ id: "u1", username: null }));
      fakeDb.seed("User", [makeUser({ id: "u1", username: "mine" })]);
      await expect(completeUsername(null, fd("mine"))).rejects.toThrow("NEXT_REDIRECT:/inbox");
      expect(fakeDb.rows("User")[0].username).toBe("mine");
    });

    it("saves the username and redirects to /inbox", async () => {
      m.auth.mockResolvedValue(makeSession({ id: "u1", username: null }));
      fakeDb.seed("User", [makeUser({ id: "u1", username: null })]);

      await expect(completeUsername(null, fd("  alice  "))).rejects.toThrow(
        "NEXT_REDIRECT:/inbox",
      );
      expect(fakeDb.rows("User")[0].username).toBe("alice");
    });
  });

  // ── checkUsernameAvailable ──────────────────────────────────────────

  describe("checkUsernameAvailable", () => {
    it("rejects invalid, empty and reserved usernames", async () => {
      expect(await checkUsernameAvailable("")).toEqual({ available: false });
      expect(await checkUsernameAvailable("ab")).toEqual({ available: false });
      expect(await checkUsernameAvailable("bad name")).toEqual({ available: false });
      expect(await checkUsernameAvailable("Settings")).toEqual({ available: false });
    });

    it("reports existing usernames as unavailable and free ones as available", async () => {
      fakeDb.seed("User", [makeUser({ id: "u1", username: "alice" })]);
      expect(await checkUsernameAvailable("alice")).toEqual({ available: false });
      expect(await checkUsernameAvailable("bob")).toEqual({ available: true });
    });
  });
});
