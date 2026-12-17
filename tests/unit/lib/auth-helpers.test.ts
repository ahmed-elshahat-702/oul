import { describe, expect, it, vi, beforeEach } from "vitest";
import { fakeDb } from "@/tests/helpers/fake-db";
import { makeSession, makeUser } from "@/tests/helpers/fixtures";

const { authMock } = vi.hoisted(() => ({ authMock: vi.fn() }));
const { redirectMock } = vi.hoisted(() => ({ redirectMock: vi.fn() }));

vi.mock("@/auth", () => ({ auth: authMock }));
vi.mock("@/prisma/db", () => ({ db: fakeDb.db }));
vi.mock("next/navigation", () => ({ redirect: redirectMock }));

import {
  getOptionalSession,
  requireAuth,
  requireCompleteProfile,
} from "@/lib/auth-helpers";

describe("lib/auth-helpers", () => {
  beforeEach(() => {
    fakeDb.reset();
    authMock.mockReset();
    redirectMock.mockReset();
    redirectMock.mockImplementation((url: string) => {
      throw new Error(`REDIRECT:${url}`);
    });
  });

  describe("requireAuth", () => {
    it("returns the session when authenticated", async () => {
      const session = makeSession();
      authMock.mockResolvedValue(session);
      expect(await requireAuth()).toBe(session);
    });

    it("redirects to /login when unauthenticated", async () => {
      authMock.mockResolvedValue(null);
      await expect(requireAuth()).rejects.toThrow("REDIRECT:/login");
    });
  });

  describe("requireCompleteProfile", () => {
    it("redirects to /login when unauthenticated", async () => {
      authMock.mockResolvedValue(null);
      await expect(requireCompleteProfile()).rejects.toThrow("REDIRECT:/login");
    });

    it("returns the session when username is present", async () => {
      const session = makeSession({ username: "alice" });
      authMock.mockResolvedValue(session);
      expect(await requireCompleteProfile()).toBe(session);
      expect(fakeDb.calls).toHaveLength(0);
    });

    it("backfills username from the database when missing in the session", async () => {
      fakeDb.seed("User", [makeUser({ id: "user-1", username: "from-db" })]);
      const session = makeSession({ username: null });
      authMock.mockResolvedValue(session);

      const result = await requireCompleteProfile();
      expect(result.user.username).toBe("from-db");
      expect(session.user.username).toBe("from-db");
    });

    it("redirects to /complete-profile when no username exists anywhere", async () => {
      fakeDb.seed("User", [makeUser({ id: "user-1", username: null })]);
      authMock.mockResolvedValue(makeSession({ username: null }));

      await expect(requireCompleteProfile()).rejects.toThrow("REDIRECT:/complete-profile");
    });
  });

  describe("getOptionalSession", () => {
    it("returns the auth result without redirecting", async () => {
      authMock.mockResolvedValue(null);
      expect(await getOptionalSession()).toBeNull();

      const session = makeSession();
      authMock.mockResolvedValue(session);
      expect(await getOptionalSession()).toBe(session);
      expect(redirectMock).not.toHaveBeenCalled();
    });
  });
});
